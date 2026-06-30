import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  jobsTable,
  stagesTable,
  applicationsTable,
  activityTable,
  candidatesTable,
  resumesTable,
} from "@workspace/db";
import { and, count, eq, inArray, notInArray, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  ListJobsQueryParams,
  ListJobsResponse,
  CreateJobBody,
  CreateJobResponse,
  ReorderJobsBody,
  ReorderJobsResponse,
  GenerateJobDraftBody,
  GenerateJobDraftResponse,
  GetJobParams,
  GetJobResponse,
  UpdateJobParams,
  UpdateJobBody,
  UpdateJobResponse,
  DeleteJobParams,
  ListStagesParams,
  ListStagesResponse,
  CreateStageParams,
  CreateStageBody,
  CreateStageResponse,
  UpdateStageParams,
  UpdateStageBody,
  UpdateStageResponse,
  DeleteStageParams,
  RecommendCandidatesParams,
  RecommendCandidatesResponse,
  JobLeaderboardParams,
  JobLeaderboardResponse,
} from "@workspace/api-zod";
import {
  companyIdForJob,
  iso,
  requireMember,
  requireUserId,
} from "../lib/ats";
import {
  jsonCompletion,
  clampScore,
  aiUnavailableMessage,
  aiErrorStatus,
  chunk,
  mapSettledWithConcurrency,
} from "../lib/ai";

const router: IRouter = Router();

// Batch AI ranking: process applicants/candidates in small chunks with bounded
// concurrency so large jobs stay responsive and one failed chunk degrades to
// partial results instead of failing the whole request.
const AI_RANKING_CHUNK_SIZE = 10;
const AI_RANKING_CONCURRENCY = 3;
const AI_RECOMMENDATION_LIMIT = 10;

// Postgres unique_violation. Raised when two stages on the same job would share
// a position, enforced by the stages_job_id_position_unique index.
const PG_UNIQUE_VIOLATION = "23505";

function isUniqueViolation(err: unknown): boolean {
  // Drizzle wraps the driver error in a DrizzleQueryError, so the pg error
  // (which carries the SQLSTATE code) may sit on the cause chain.
  let current: unknown = err;
  while (typeof current === "object" && current !== null) {
    if ((current as { code?: unknown }).code === PG_UNIQUE_VIOLATION) {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

const DEFAULT_STAGES = [
  { name: "Applied", color: "#64748b", isFinal: 0, notifyOnMove: 1 },
  { name: "Screening", color: "#6366f1", isFinal: 0, notifyOnMove: 1 },
  { name: "Interview", color: "#8b5cf6", isFinal: 0, notifyOnMove: 1 },
  { name: "Offer", color: "#f59e0b", isFinal: 0, notifyOnMove: 1 },
  { name: "Hired", color: "#10b981", isFinal: 1, notifyOnMove: 1 },
  { name: "Rejected", color: "#ef4444", isFinal: 1, notifyOnMove: 1 },
];

function serializeJob(job: typeof jobsTable.$inferSelect, candidateCount = 0) {
  return {
    id: job.id,
    companyId: job.companyId,
    title: job.title,
    department: job.department,
    location: job.location,
    employmentType: job.employmentType,
    description: job.description,
    requirements: job.requirements,
    status: job.status,
    position: job.position,
    candidateCount,
    createdAt: iso(job.createdAt),
  };
}

router.get("/jobs", async (req, res) => {
  const query = ListJobsQueryParams.parse(req.query);
  const member = await requireMember(req, res, query.companyId);
  if (!member) return;

  const conditions = [eq(jobsTable.companyId, query.companyId)];
  if (query.status) {
    conditions.push(
      eq(jobsTable.status, query.status as typeof jobsTable.$inferSelect.status),
    );
  }

  const jobs = await db
    .select()
    .from(jobsTable)
    .where(and(...conditions))
    .orderBy(
      sql`${jobsTable.position} ASC`,
      sql`${jobsTable.createdAt} DESC`,
    );

  const counts = await db
    .select({
      jobId: applicationsTable.jobId,
      total: count(applicationsTable.id),
    })
    .from(applicationsTable)
    .where(
      sql`${applicationsTable.jobId} IN (SELECT id FROM jobs WHERE company_id = ${query.companyId})`,
    )
    .groupBy(applicationsTable.jobId);
  const countByJob = new Map(counts.map((c) => [c.jobId, Number(c.total)]));

  res.json(
    ListJobsResponse.parse(
      jobs.map((j) => serializeJob(j, countByJob.get(j.id) ?? 0)),
    ),
  );
});

router.post("/jobs", async (req, res) => {
  const body = CreateJobBody.parse(req.body);
  const member = await requireMember(req, res, body.companyId);
  if (!member) return;

  // New jobs go to the top of the manual order (most negative position) so
  // they appear first without rewriting every existing row.
  const [{ minPosition }] = await db
    .select({ minPosition: sql<number>`COALESCE(MIN(${jobsTable.position}), 0)` })
    .from(jobsTable)
    .where(eq(jobsTable.companyId, body.companyId));

  const [job] = await db
    .insert(jobsTable)
    .values({
      companyId: body.companyId,
      title: body.title,
      department: body.department,
      location: body.location,
      employmentType:
        (body.employmentType as typeof jobsTable.$inferSelect.employmentType) ??
        "full_time",
      description: body.description,
      requirements: body.requirements,
      status:
        (body.status as typeof jobsTable.$inferSelect.status) ?? "open",
      position: Number(minPosition) - 1,
    })
    .returning();

  await db.insert(stagesTable).values(
    DEFAULT_STAGES.map((s, idx) => ({
      jobId: job.id,
      name: s.name,
      position: idx,
      color: s.color,
      isFinal: s.isFinal,
      notifyOnMove: s.notifyOnMove,
    })),
  );

  await db.insert(activityTable).values({
    companyId: job.companyId,
    type: "job_created",
    message: `New job opening created: ${job.title}`,
    actorId: member.userId,
  });

  res.status(201).json(CreateJobResponse.parse(serializeJob(job, 0)));
});

// Persist manual ordering of jobs within a company. A single transactional
// bulk update keeps positions from colliding mid-update; positions are not
// uniquely indexed (unlike stages) so partial updates can't deadlock or fail.
router.post("/jobs/reorder", async (req, res) => {
  const body = ReorderJobsBody.parse(req.body);
  const member = await requireMember(req, res, body.companyId);
  if (!member) return;

  const ids = body.jobIds;
  if (ids.length === 0) {
    res.json(ReorderJobsResponse.parse([]));
    return;
  }
  if (new Set(ids).size !== ids.length) {
    res.status(400).json({ error: "Duplicate job ids in reorder request" });
    return;
  }

  // Every id must belong to this company before we write anything.
  const owned = await db
    .select({ id: jobsTable.id })
    .from(jobsTable)
    .where(
      and(eq(jobsTable.companyId, body.companyId), inArray(jobsTable.id, ids)),
    );
  if (owned.length !== ids.length) {
    res
      .status(400)
      .json({ error: "One or more jobs do not belong to this company" });
    return;
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < ids.length; i++) {
      await tx
        .update(jobsTable)
        .set({ position: i })
        .where(
          and(
            eq(jobsTable.id, ids[i]),
            eq(jobsTable.companyId, body.companyId),
          ),
        );
    }
  });

  const jobs = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.companyId, body.companyId))
    .orderBy(
      sql`${jobsTable.position} ASC`,
      sql`${jobsTable.createdAt} DESC`,
    );

  const counts = await db
    .select({
      jobId: applicationsTable.jobId,
      total: count(applicationsTable.id),
    })
    .from(applicationsTable)
    .where(
      sql`${applicationsTable.jobId} IN (SELECT id FROM jobs WHERE company_id = ${body.companyId})`,
    )
    .groupBy(applicationsTable.jobId);
  const countByJob = new Map(counts.map((c) => [c.jobId, Number(c.total)]));

  res.json(
    ReorderJobsResponse.parse(
      jobs.map((j) => serializeJob(j, countByJob.get(j.id) ?? 0)),
    ),
  );
});

const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "internship",
] as const;

router.post("/jobs/generate", async (req, res) => {
  const body = GenerateJobDraftBody.parse(req.body);
  const member = await requireMember(req, res, body.companyId);
  if (!member) return;

  const briefParts = [
    body.title ? `Title: ${body.title}` : "",
    `Brief: ${body.brief}`,
    body.context ? `Additional context: ${body.context}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content:
            'You are an expert technical recruiter writing job posts. From a short brief, draft a complete, polished job post. Respond ONLY with a compact JSON object of the form {"title": "<concise job title>", "department": "<department or null>", "location": "<location or null>", "employmentType": "<one of full_time, part_time, contract, internship>", "description": "<role overview and responsibilities, plain text with line breaks>", "requirements": "<required skills, experience, and qualifications used for candidate matching; be specific and structured>"}. employmentType MUST be exactly one of full_time, part_time, contract, internship. Do not include markdown fences.',
        },
        {
          role: "user",
          content: briefParts,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "";
    const cleaned = raw
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "")
      .trim();
    const parsed = JSON.parse(cleaned) as {
      title?: unknown;
      department?: unknown;
      location?: unknown;
      employmentType?: unknown;
      description?: unknown;
      requirements?: unknown;
    };

    const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
    const nullableStr = (v: unknown): string | null => {
      const s = str(v);
      return s.length > 0 ? s : null;
    };

    const employmentType = EMPLOYMENT_TYPES.includes(
      parsed.employmentType as (typeof EMPLOYMENT_TYPES)[number],
    )
      ? (parsed.employmentType as string)
      : "full_time";

    const draft = {
      title: str(parsed.title) || str(body.title) || "Untitled Role",
      department: nullableStr(parsed.department),
      location: nullableStr(parsed.location),
      employmentType,
      description: str(parsed.description),
      requirements: str(parsed.requirements),
    };

    res.json(GenerateJobDraftResponse.parse(draft));
  } catch (err) {
    req.log.error({ err }, "AI job generation failed");
    res.status(502).json({ error: "AI generation is temporarily unavailable" });
  }
});

router.get("/jobs/:jobId", async (req, res) => {
  const { jobId } = GetJobParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId))
    .limit(1);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const [{ total }] = await db
    .select({ total: count(applicationsTable.id) })
    .from(applicationsTable)
    .where(eq(applicationsTable.jobId, jobId));

  res.json(GetJobResponse.parse(serializeJob(job, Number(total))));
});

router.patch("/jobs/:jobId", async (req, res) => {
  const { jobId } = UpdateJobParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  const body = UpdateJobBody.parse(req.body);

  const [job] = await db
    .update(jobsTable)
    .set({
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.department !== undefined ? { department: body.department } : {}),
      ...(body.location !== undefined ? { location: body.location } : {}),
      ...(body.employmentType !== undefined
        ? {
            employmentType:
              body.employmentType as typeof jobsTable.$inferSelect.employmentType,
          }
        : {}),
      ...(body.description !== undefined
        ? { description: body.description }
        : {}),
      ...(body.requirements !== undefined
        ? { requirements: body.requirements }
        : {}),
      ...(body.status !== undefined
        ? { status: body.status as typeof jobsTable.$inferSelect.status }
        : {}),
    })
    .where(eq(jobsTable.id, jobId))
    .returning();

  res.json(UpdateJobResponse.parse(serializeJob(job, 0)));
});

router.delete("/jobs/:jobId", async (req, res) => {
  const { jobId } = DeleteJobParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  await db.delete(jobsTable).where(eq(jobsTable.id, jobId));
  res.status(204).end();
});

function serializeStage(stage: typeof stagesTable.$inferSelect) {
  return {
    id: stage.id,
    jobId: stage.jobId,
    name: stage.name,
    position: stage.position,
    color: stage.color,
    isFinal: stage.isFinal === 1,
    notifyOnMove: stage.notifyOnMove === 1,
  };
}

router.get("/jobs/:jobId/stages", async (req, res) => {
  const { jobId } = ListStagesParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const stages = await db
    .select()
    .from(stagesTable)
    .where(eq(stagesTable.jobId, jobId))
    .orderBy(stagesTable.position);

  res.json(ListStagesResponse.parse(stages.map(serializeStage)));
});

router.post("/jobs/:jobId/stages", async (req, res) => {
  const { jobId } = CreateStageParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  const body = CreateStageBody.parse(req.body);

  let stage;
  try {
    stage = await db.transaction(async (tx) => {
      // Serialize concurrent stage creation per job so two inserts cannot
      // derive (and collide on) the same auto-computed position.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${jobId})`);

      let position = body.position;
      if (position === undefined) {
        const [{ max }] = await tx
          .select({
            max: sql<number>`COALESCE(MAX(${stagesTable.position}), -1)`,
          })
          .from(stagesTable)
          .where(eq(stagesTable.jobId, jobId));
        position = Number(max) + 1;
      }

      const [created] = await tx
        .insert(stagesTable)
        .values({
          jobId,
          name: body.name,
          position,
          color: body.color ?? "#6366f1",
          isFinal: body.isFinal ? 1 : 0,
          notifyOnMove: body.notifyOnMove === false ? 0 : 1,
        })
        .returning();

      return created;
    });
  } catch (err) {
    // The DB-level unique index is the final guard: an explicit position that
    // collides with an existing stage on this job lands here.
    if (isUniqueViolation(err)) {
      res
        .status(409)
        .json({ error: "A stage already occupies that position for this job" });
      return;
    }
    throw err;
  }

  res.status(201).json(CreateStageResponse.parse(serializeStage(stage)));
});

router.patch("/stages/:stageId", async (req, res) => {
  const { stageId } = UpdateStageParams.parse(req.params);
  const [existing] = await db
    .select()
    .from(stagesTable)
    .where(eq(stagesTable.id, stageId))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: "Stage not found" });
    return;
  }
  const companyId = await companyIdForJob(existing.jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  const body = UpdateStageBody.parse(req.body);

  let stage;
  try {
    [stage] = await db
      .update(stagesTable)
      .set({
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.color !== undefined ? { color: body.color } : {}),
        ...(body.position !== undefined ? { position: body.position } : {}),
        ...(body.isFinal !== undefined ? { isFinal: body.isFinal ? 1 : 0 } : {}),
        ...(body.notifyOnMove !== undefined
          ? { notifyOnMove: body.notifyOnMove ? 1 : 0 }
          : {}),
      })
      .where(eq(stagesTable.id, stageId))
      .returning();
  } catch (err) {
    // Moving a stage onto a position already held by a sibling stage on the
    // same job is rejected by the unique index rather than corrupting order.
    if (isUniqueViolation(err)) {
      res
        .status(409)
        .json({ error: "A stage already occupies that position for this job" });
      return;
    }
    throw err;
  }

  res.json(UpdateStageResponse.parse(serializeStage(stage)));
});

function serializeCandidate(c: typeof candidatesTable.$inferSelect) {
  return {
    id: c.id,
    companyId: c.companyId,
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone,
    currentTitle: c.currentTitle,
    currentCompany: c.currentCompany,
    location: c.location,
    linkedinUrl: c.linkedinUrl,
    avatarUrl: c.avatarUrl,
    createdAt: iso(c.createdAt),
  };
}

function candidateProfileText(
  c: typeof candidatesTable.$inferSelect,
  resumeContent: string | null,
): string {
  return [
    `Candidate #${c.id}: ${c.firstName} ${c.lastName}`,
    c.currentTitle ? `Current title: ${c.currentTitle}` : "",
    c.currentCompany ? `Current company: ${c.currentCompany}` : "",
    c.location ? `Location: ${c.location}` : "",
    resumeContent ? `Resume:\n${resumeContent}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function jobProfileText(job: typeof jobsTable.$inferSelect): string {
  return [
    `Job title: ${job.title}`,
    job.department ? `Department: ${job.department}` : "",
    job.location ? `Location: ${job.location}` : "",
    job.description ? `Description:\n${job.description}` : "",
    job.requirements ? `Requirements:\n${job.requirements}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function latestResumeByCandidate(
  candidateIds: number[],
): Promise<Map<number, string | null>> {
  const map = new Map<number, string | null>();
  if (candidateIds.length === 0) return map;
  const resumes = await db
    .select()
    .from(resumesTable)
    .where(inArray(resumesTable.candidateId, candidateIds))
    .orderBy(sql`${resumesTable.version} DESC`);
  for (const r of resumes) {
    if (!map.has(r.candidateId)) {
      map.set(r.candidateId, r.content ?? null);
    }
  }
  return map;
}

router.post("/jobs/:jobId/recommended-candidates", async (req, res) => {
  const { jobId } = RecommendCandidatesParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member || companyId == null) return;

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId))
    .limit(1);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const applied = await db
    .select({ candidateId: applicationsTable.candidateId })
    .from(applicationsTable)
    .where(eq(applicationsTable.jobId, jobId));
  const appliedIds = applied.map((a) => a.candidateId);

  const conditions = [eq(candidatesTable.companyId, companyId)];
  if (appliedIds.length > 0) {
    conditions.push(notInArray(candidatesTable.id, appliedIds));
  }
  const pool = await db
    .select()
    .from(candidatesTable)
    .where(and(...conditions))
    .orderBy(sql`${candidatesTable.createdAt} DESC`)
    .limit(40);

  if (pool.length === 0) {
    res.json(RecommendCandidatesResponse.parse([]));
    return;
  }

  const resumeMap = await latestResumeByCandidate(pool.map((c) => c.id));

  // Rank the candidate pool in chunks so a single slow/failed model call only
  // costs us that chunk's results rather than the whole request. Each chunk's
  // scores are absolute fit (0-100), so partial results merge and sort cleanly.
  const validIds = new Set(pool.map((c) => c.id));
  const groups = chunk(pool, AI_RANKING_CHUNK_SIZE);
  const settled = await mapSettledWithConcurrency(
    groups,
    AI_RANKING_CONCURRENCY,
    async (group) => {
      const profiles = group
        .map((c) => candidateProfileText(c, resumeMap.get(c.id) ?? null))
        .join("\n\n---\n\n");
      const parsed = await jsonCompletion<{
        candidates?: { candidateId?: number; score?: number; reason?: string }[];
      }>(
        'You are an expert technical recruiter sourcing from a past-applicant pool. Given a job and a list of candidates, return the strongest matches. Respond ONLY with a compact JSON object (no markdown fences) of the form {"candidates": [{"candidateId": <id>, "score": <integer 0-100 fit>, "reason": "<one-sentence rationale>"}]}. Include only genuinely relevant candidates, ranked best first. Always provide a non-empty reason for each.',
        `JOB:\n${jobProfileText(job)}\n\nCANDIDATES:\n${profiles}`,
      );
      const list = Array.isArray(parsed.candidates) ? parsed.candidates : [];
      return list
        .filter(
          (r) =>
            typeof r.candidateId === "number" &&
            validIds.has(r.candidateId) &&
            typeof r.reason === "string" &&
            r.reason.trim().length > 0,
        )
        .map((r) => ({
          candidateId: r.candidateId as number,
          score: clampScore(r.score, 0),
          reason: (r.reason as string).trim(),
        }));
    },
  );

  const ranked: { candidateId: number; score: number; reason: string }[] = [];
  let failures = 0;
  let lastError: unknown;
  for (const outcome of settled) {
    if (outcome.status === "fulfilled") {
      ranked.push(...outcome.value);
    } else {
      failures++;
      lastError = outcome.reason;
    }
  }

  // Only fail outright when every chunk failed; otherwise serve what we have.
  if (ranked.length === 0) {
    req.log.error({ err: lastError }, "AI recommendation failed");
    res
      .status(aiErrorStatus(lastError))
      .json({ error: aiUnavailableMessage("AI recommendations", lastError) });
    return;
  }
  if (failures > 0) {
    req.log.warn(
      { failures, total: groups.length, err: lastError },
      "AI recommendation partially failed; returning partial results",
    );
  }

  // Best score wins; cap the merged list to the strongest matches overall.
  ranked.sort((a, b) => b.score - a.score);
  const topRanked = ranked.slice(0, AI_RECOMMENDATION_LIMIT);

  const byId = new Map(pool.map((c) => [c.id, c]));
  const result = topRanked
    .map((r) => {
      const candidate = byId.get(r.candidateId);
      if (!candidate) return null;
      return {
        candidate: serializeCandidate(candidate),
        score: r.score,
        reason: r.reason,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  res.json(RecommendCandidatesResponse.parse(result));
});

router.post("/jobs/:jobId/leaderboard", async (req, res) => {
  const { jobId } = JobLeaderboardParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId))
    .limit(1);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const rows = await db
    .select({ app: applicationsTable, candidate: candidatesTable })
    .from(applicationsTable)
    .innerJoin(
      candidatesTable,
      eq(applicationsTable.candidateId, candidatesTable.id),
    )
    .where(eq(applicationsTable.jobId, jobId));

  if (rows.length === 0) {
    res.json(JobLeaderboardResponse.parse([]));
    return;
  }

  const resumeMap = await latestResumeByCandidate(
    rows.map((r) => r.candidate.id),
  );

  // Rank applicants in chunks with bounded concurrency. Scores are absolute fit
  // (0-100) per applicant, so chunk results merge and re-sort into one board;
  // a slow/failed chunk only drops its own applicants, not the whole board.
  const validIds = new Set(rows.map((r) => r.app.id));
  const groups = chunk(rows, AI_RANKING_CHUNK_SIZE);
  const settled = await mapSettledWithConcurrency(
    groups,
    AI_RANKING_CONCURRENCY,
    async (group) => {
      const profiles = group
        .map(
          (r) =>
            `Application #${r.app.id}\n${candidateProfileText(
              r.candidate,
              resumeMap.get(r.candidate.id) ?? null,
            )}`,
        )
        .join("\n\n---\n\n");
      const parsed = await jsonCompletion<{
        entries?: {
          applicationId?: number;
          score?: number;
          rationale?: string;
        }[];
      }>(
        'You are an expert technical recruiter ranking applicants for a role. Respond ONLY with a compact JSON object (no markdown fences) of the form {"entries": [{"applicationId": <id>, "score": <integer 0-100 fit>, "rationale": "<one-line rationale>"}]}. Rank every application provided, best first. Always provide a non-empty rationale.',
        `JOB:\n${jobProfileText(job)}\n\nAPPLICANTS:\n${profiles}`,
      );
      const list = Array.isArray(parsed.entries) ? parsed.entries : [];
      return list
        .filter(
          (e) =>
            typeof e.applicationId === "number" &&
            validIds.has(e.applicationId) &&
            typeof e.rationale === "string" &&
            e.rationale.trim().length > 0,
        )
        .map((e) => ({
          applicationId: e.applicationId as number,
          score: clampScore(e.score, 0),
          rationale: (e.rationale as string).trim(),
        }));
    },
  );

  const ranked: { applicationId: number; score: number; rationale: string }[] = [];
  let failures = 0;
  let lastError: unknown;
  for (const outcome of settled) {
    if (outcome.status === "fulfilled") {
      ranked.push(...outcome.value);
    } else {
      failures++;
      lastError = outcome.reason;
    }
  }

  // Only fail outright when every chunk failed; otherwise serve what we have.
  if (ranked.length === 0) {
    req.log.error({ err: lastError }, "AI leaderboard failed");
    res
      .status(aiErrorStatus(lastError))
      .json({ error: aiUnavailableMessage("AI leaderboard", lastError) });
    return;
  }
  if (failures > 0) {
    req.log.warn(
      { failures, total: groups.length, err: lastError },
      "AI leaderboard partially failed; returning partial results",
    );
  }

  ranked.sort((a, b) => b.score - a.score);

  const byAppId = new Map(rows.map((r) => [r.app.id, r]));
  const result = ranked
    .map((r) => {
      const row = byAppId.get(r.applicationId);
      if (!row) return null;
      return {
        applicationId: row.app.id,
        candidateId: row.candidate.id,
        candidateName: `${row.candidate.firstName} ${row.candidate.lastName}`,
        score: r.score,
        rationale: r.rationale,
        screeningFlag: row.app.screeningFlag ?? null,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  res.json(JobLeaderboardResponse.parse(result));
});

router.delete("/stages/:stageId", async (req, res) => {
  const { stageId } = DeleteStageParams.parse(req.params);
  const [existing] = await db
    .select()
    .from(stagesTable)
    .where(eq(stagesTable.id, stageId))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: "Stage not found" });
    return;
  }
  const companyId = await companyIdForJob(existing.jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const remaining = await db
    .select({ id: stagesTable.id })
    .from(stagesTable)
    .where(eq(stagesTable.jobId, existing.jobId));
  if (remaining.length <= 1) {
    res.status(400).json({ error: "A job must have at least one stage" });
    return;
  }

  const fallback = remaining.find((s) => s.id !== stageId);
  if (fallback) {
    await db
      .update(applicationsTable)
      .set({ stageId: fallback.id })
      .where(eq(applicationsTable.stageId, stageId));
  }

  await db.delete(stagesTable).where(eq(stagesTable.id, stageId));
  res.status(204).end();
});

export default router;
