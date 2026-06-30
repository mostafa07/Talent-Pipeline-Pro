import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  jobsTable,
  stagesTable,
  applicationsTable,
  activityTable,
} from "@workspace/db";
import { and, count, eq, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  ListJobsQueryParams,
  ListJobsResponse,
  CreateJobBody,
  CreateJobResponse,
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
} from "@workspace/api-zod";
import { companyIdForJob, iso, requireMember } from "../lib/ats";

const router: IRouter = Router();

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
    .orderBy(sql`${jobsTable.createdAt} DESC`);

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
