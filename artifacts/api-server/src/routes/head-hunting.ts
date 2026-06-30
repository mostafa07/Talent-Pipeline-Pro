import { Router, type IRouter } from "express";
import {
  db,
  jobsTable,
  candidatesTable,
  applicationsTable,
  stagesTable,
  activityTable,
} from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  SearchHeadHuntingParams,
  SearchHeadHuntingBody,
  SearchHeadHuntingResponse,
  ImportHeadHuntingParams,
  ImportHeadHuntingBody,
  ImportHeadHuntingResponse,
} from "@workspace/api-zod";
import {
  companyIdForJob,
  findCandidateByEmail,
  requireProMember,
} from "../lib/ats";
import {
  getSourcingProvider,
  SourcingNotConfiguredError,
  type SourcedProfile,
} from "../lib/sourcing";

const router: IRouter = Router();

type RankedProfile = SourcedProfile & {
  matchScore: number;
  matchSummary: string;
};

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

function profileText(p: SourcedProfile): string {
  return [
    `Name: ${p.firstName} ${p.lastName}`,
    p.title ? `Title: ${p.title}` : "",
    p.company ? `Company: ${p.company}` : "",
    p.location ? `Location: ${p.location}` : "",
    p.skills.length ? `Skills: ${p.skills.join(", ")}` : "",
    p.summary ? `Summary: ${p.summary}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function rankProfiles(
  job: typeof jobsTable.$inferSelect,
  profiles: SourcedProfile[],
): Promise<RankedProfile[]> {
  if (profiles.length === 0) return [];

  const candidatesBlock = profiles
    .map((p, i) => `#${i}\n${profileText(p)}`)
    .join("\n\n");

  const completion = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    messages: [
      {
        role: "system",
        content:
          'You are an expert technical sourcer. Score how well each sourced candidate fits the job. Respond ONLY with a compact JSON array of the form [{"index": <number matching the candidate #>, "score": <integer 0-100>, "summary": "<1-2 sentence rationale>"}]. Include every candidate exactly once. Do not include markdown fences.',
      },
      {
        role: "user",
        content: `JOB:\n${jobProfileText(job)}\n\nCANDIDATES:\n${candidatesBlock}`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content?.trim() ?? "";
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  const byIndex = new Map<number, { score: number; summary: string }>();
  try {
    const parsed = JSON.parse(cleaned) as Array<{
      index?: number;
      score?: number;
      summary?: string;
    }>;
    for (const item of parsed) {
      if (typeof item.index === "number") {
        byIndex.set(item.index, {
          score:
            typeof item.score === "number"
              ? Math.max(0, Math.min(100, Math.round(item.score)))
              : 0,
          summary:
            typeof item.summary === "string" ? item.summary : "No rationale provided.",
        });
      }
    }
  } catch {
    // Fall through: leave byIndex empty so defaults apply below.
  }

  const ranked: RankedProfile[] = profiles.map((p, i) => {
    const r = byIndex.get(i);
    return {
      ...p,
      matchScore: r?.score ?? 0,
      matchSummary: r?.summary ?? "AI ranking unavailable for this profile.",
    };
  });

  ranked.sort((a, b) => b.matchScore - a.matchScore);
  return ranked;
}

router.post("/jobs/:jobId/head-hunting/search", async (req, res) => {
  const { jobId } = SearchHeadHuntingParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireProMember(req, res, companyId);
  if (!member) return;
  const body = SearchHeadHuntingBody.parse(req.body);

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId))
    .limit(1);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const provider = getSourcingProvider();
  if (!provider.isConfigured()) {
    res.status(503).json({
      error:
        "Candidate sourcing provider is not configured. Set CANDIDATE_SEARCH_API_URL and CANDIDATE_SEARCH_API_KEY.",
    });
    return;
  }

  const keywords =
    body.keywords?.trim() ||
    [job.title, job.department].filter(Boolean).join(" ");
  const location = body.location?.trim() || job.location || undefined;
  const limit = Math.max(1, Math.min(25, body.limit ?? 10));

  let profiles: SourcedProfile[];
  try {
    profiles = await provider.search({ keywords, location, limit });
  } catch (err) {
    if (err instanceof SourcingNotConfiguredError) {
      res.status(503).json({ error: err.message });
      return;
    }
    req.log.error({ err }, "Candidate sourcing failed");
    res.status(502).json({ error: "Candidate sourcing is temporarily unavailable" });
    return;
  }

  let ranked: RankedProfile[];
  try {
    ranked = await rankProfiles(job, profiles);
  } catch (err) {
    req.log.error({ err }, "AI ranking failed");
    res.status(502).json({ error: "AI ranking is temporarily unavailable" });
    return;
  }

  res.json(
    SearchHeadHuntingResponse.parse({
      jobId,
      provider: provider.name,
      results: ranked,
    }),
  );
});

router.post("/jobs/:jobId/head-hunting/import", async (req, res) => {
  const { jobId } = ImportHeadHuntingParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireProMember(req, res, companyId);
  if (!member) return;
  const body = ImportHeadHuntingBody.parse(req.body);

  if (companyId === null) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId))
    .limit(1);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const [firstStage] = await db
    .select()
    .from(stagesTable)
    .where(eq(stagesTable.jobId, jobId))
    .orderBy(stagesTable.position)
    .limit(1);
  if (!firstStage) {
    res.status(400).json({ error: "Job has no pipeline stages" });
    return;
  }

  const applicationIds: number[] = [];

  for (const sourced of body.candidates) {
    let candidateId: number;
    const existing = await findCandidateByEmail(companyId, sourced.email);
    if (existing) {
      candidateId = existing.id;
    } else {
      const [candidate] = await db
        .insert(candidatesTable)
        .values({
          companyId,
          firstName: sourced.firstName,
          lastName: sourced.lastName,
          email: sourced.email ?? null,
          currentTitle: sourced.title ?? null,
          currentCompany: sourced.company ?? null,
          location: sourced.location ?? null,
          linkedinUrl: sourced.linkedinUrl ?? null,
        })
        .returning();
      candidateId = candidate.id;
    }

    const [dupe] = await db
      .select({ id: applicationsTable.id })
      .from(applicationsTable)
      .where(
        and(
          eq(applicationsTable.jobId, jobId),
          eq(applicationsTable.candidateId, candidateId),
        ),
      )
      .limit(1);
    if (dupe) {
      continue;
    }

    const [app] = await db
      .insert(applicationsTable)
      .values({
        jobId,
        candidateId,
        stageId: firstStage.id,
        source: "agency",
        aiScore: Math.max(0, Math.min(100, Math.round(sourced.matchScore))),
        aiSummary: sourced.matchSummary,
      })
      .returning();
    applicationIds.push(app.id);

    await db.insert(activityTable).values({
      companyId,
      type: "candidate_added",
      message: `${sourced.firstName} ${sourced.lastName} sourced via Head Hunting AI for ${job.title}`,
      actorId: member.userId,
    });
  }

  res.json(
    ImportHeadHuntingResponse.parse({
      imported: applicationIds.length,
      applicationIds,
    }),
  );
});

export default router;
