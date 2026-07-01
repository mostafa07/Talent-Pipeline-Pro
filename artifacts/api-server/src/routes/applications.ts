import { createHash } from "node:crypto";
import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  applicationsTable,
  candidatesTable,
  jobsTable,
  stagesTable,
  resumesTable,
  notesTable,
  interviewsTable,
  feedbackTable,
  emailsTable,
  usersTable,
  activityTable,
} from "@workspace/db";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  jsonCompletion,
  clampScore,
  asStringArray,
  AiError,
  aiUnavailableMessage,
  aiErrorStatus,
} from "../lib/ai";
import type { AiBreakdown } from "@workspace/db";
import {
  ListJobApplicationsParams,
  ListJobApplicationsResponse,
  CreateApplicationBody,
  CreateApplicationResponse,
  ReorderApplicationsParams,
  ReorderApplicationsBody,
  ReorderApplicationsResponse,
  GetApplicationParams,
  GetApplicationResponse,
  UpdateApplicationParams,
  UpdateApplicationBody,
  UpdateApplicationResponse,
  DeleteApplicationParams,
  AnalyzeApplicationParams,
  AnalyzeApplicationBody,
  AnalyzeApplicationResponse,
  ListNotesParams,
  ListNotesResponse,
  CreateNoteParams,
  CreateNoteBody,
  CreateNoteResponse,
  ListInterviewsParams,
  ListInterviewsResponse,
  CreateInterviewParams,
  CreateInterviewBody,
  CreateInterviewResponse,
  UpdateInterviewParams,
  UpdateInterviewBody,
  UpdateInterviewResponse,
  ListFeedbackParams,
  ListFeedbackResponse,
  CreateFeedbackParams,
  CreateFeedbackBody,
  CreateFeedbackResponse,
  ListEmailsParams,
  ListEmailsResponse,
  SendEmailParams,
  SendEmailBody,
  SendEmailResponse,
  DraftEmailParams,
  DraftEmailBody,
  DraftEmailResponse,
  SummarizeFeedbackParams,
  SummarizeFeedbackResponse,
} from "@workspace/api-zod";
import {
  companyIdForApplication,
  companyIdForJob,
  iso,
  requireMember,
} from "../lib/ats";
import { sendCandidateEmail } from "../lib/email";

const router: IRouter = Router();

type CandidateRow = typeof candidatesTable.$inferSelect;

function serializeCandidate(c: CandidateRow) {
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

function serializeApplication(
  app: typeof applicationsTable.$inferSelect,
  candidate: CandidateRow | null,
  jobTitle: string | null,
) {
  return {
    id: app.id,
    jobId: app.jobId,
    candidateId: app.candidateId,
    stageId: app.stageId,
    source: app.source,
    status: app.status,
    rating: app.rating,
    aiScore: app.aiScore,
    aiSummary: app.aiSummary,
    aiBreakdown: app.aiBreakdown ?? null,
    screeningFlag: app.screeningFlag ?? null,
    appliedAt: iso(app.appliedAt),
    position: app.position,
    candidate: candidate ? serializeCandidate(candidate) : null,
    jobTitle,
  };
}

router.get("/jobs/:jobId/applications", async (req, res) => {
  const { jobId } = ListJobApplicationsParams.parse(req.params);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const rows = await db
    .select({
      app: applicationsTable,
      candidate: candidatesTable,
      jobTitle: jobsTable.title,
    })
    .from(applicationsTable)
    .innerJoin(
      candidatesTable,
      eq(applicationsTable.candidateId, candidatesTable.id),
    )
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(
      and(
        eq(applicationsTable.jobId, jobId),
        isNull(candidatesTable.archivedAt),
      ),
    )
    .orderBy(
      sql`${applicationsTable.position} ASC`,
      sql`${applicationsTable.appliedAt} DESC`,
    );

  res.json(
    ListJobApplicationsResponse.parse(
      rows.map((r) => serializeApplication(r.app, r.candidate, r.jobTitle)),
    ),
  );
});

router.post("/applications", async (req, res) => {
  const body = CreateApplicationBody.parse(req.body);
  const companyId = await companyIdForJob(body.jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [candidateRow] = await db
    .select({ companyId: candidatesTable.companyId })
    .from(candidatesTable)
    .where(eq(candidatesTable.id, body.candidateId))
    .limit(1);
  if (!candidateRow || candidateRow.companyId !== companyId) {
    res.status(400).json({ error: "Candidate does not belong to this company" });
    return;
  }

  let stageId = body.stageId;
  if (stageId === undefined) {
    const [stage] = await db
      .select()
      .from(stagesTable)
      .where(eq(stagesTable.jobId, body.jobId))
      .orderBy(stagesTable.position)
      .limit(1);
    if (!stage) {
      res.status(400).json({ error: "Job has no pipeline stages" });
      return;
    }
    stageId = stage.id;
  } else {
    const [stage] = await db
      .select({ jobId: stagesTable.jobId })
      .from(stagesTable)
      .where(eq(stagesTable.id, stageId))
      .limit(1);
    if (!stage || stage.jobId !== body.jobId) {
      res.status(400).json({ error: "Stage does not belong to this job" });
      return;
    }
  }

  // Land new cards at the top of their stage (most negative position) without
  // rewriting existing rows.
  const [{ minPosition }] = await db
    .select({
      minPosition: sql<number>`COALESCE(MIN(${applicationsTable.position}), 0)`,
    })
    .from(applicationsTable)
    .where(eq(applicationsTable.stageId, stageId));

  const [app] = await db
    .insert(applicationsTable)
    .values({
      jobId: body.jobId,
      candidateId: body.candidateId,
      stageId,
      source: (body.source as typeof applicationsTable.$inferSelect.source) ??
        "portal",
      position: Number(minPosition) - 1,
    })
    .returning();

  const [candidate] = await db
    .select()
    .from(candidatesTable)
    .where(eq(candidatesTable.id, body.candidateId))
    .limit(1);
  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, body.jobId))
    .limit(1);

  if (candidate && job) {
    await db.insert(activityTable).values({
      companyId: job.companyId,
      type: "candidate_added",
      message: `${candidate.firstName} ${candidate.lastName} added to ${job.title}`,
      actorId: member.userId,
    });
  }

  res.status(201).json(
    CreateApplicationResponse.parse(
      serializeApplication(app, candidate ?? null, job?.title ?? null),
    ),
  );
});

// Persist manual within-stage ordering of candidate cards. Transactional bulk
// update; positions aren't uniquely indexed so interim collisions are fine.
router.post("/jobs/:jobId/applications/reorder", async (req, res) => {
  const { jobId } = ReorderApplicationsParams.parse(req.params);
  const body = ReorderApplicationsBody.parse(req.body);
  const companyId = await companyIdForJob(jobId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  // Stage must belong to this job (and therefore this company).
  const [stage] = await db
    .select({ jobId: stagesTable.jobId })
    .from(stagesTable)
    .where(eq(stagesTable.id, body.stageId))
    .limit(1);
  if (!stage || stage.jobId !== jobId) {
    res.status(400).json({ error: "Stage does not belong to this job" });
    return;
  }

  const ids = body.applicationIds;
  if (new Set(ids).size !== ids.length) {
    res
      .status(400)
      .json({ error: "Duplicate application ids in reorder request" });
    return;
  }

  if (ids.length > 0) {
    // Every id must belong to this stage before we write anything.
    const owned = await db
      .select({ id: applicationsTable.id })
      .from(applicationsTable)
      .where(
        and(
          eq(applicationsTable.stageId, body.stageId),
          inArray(applicationsTable.id, ids),
        ),
      );
    if (owned.length !== ids.length) {
      res
        .status(400)
        .json({ error: "One or more cards do not belong to this stage" });
      return;
    }

    await db.transaction(async (tx) => {
      for (let i = 0; i < ids.length; i++) {
        await tx
          .update(applicationsTable)
          .set({ position: i })
          .where(
            and(
              eq(applicationsTable.id, ids[i]),
              eq(applicationsTable.stageId, body.stageId),
            ),
          );
      }
    });
  }

  const rows = await db
    .select({
      app: applicationsTable,
      candidate: candidatesTable,
      jobTitle: jobsTable.title,
    })
    .from(applicationsTable)
    .innerJoin(
      candidatesTable,
      eq(applicationsTable.candidateId, candidatesTable.id),
    )
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(
      and(
        eq(applicationsTable.stageId, body.stageId),
        isNull(candidatesTable.archivedAt),
      ),
    )
    .orderBy(
      sql`${applicationsTable.position} ASC`,
      sql`${applicationsTable.appliedAt} DESC`,
    );

  res.json(
    ReorderApplicationsResponse.parse(
      rows.map((r) => serializeApplication(r.app, r.candidate, r.jobTitle)),
    ),
  );
});

async function loadApplicationView(applicationId: number) {
  const [row] = await db
    .select({
      app: applicationsTable,
      candidate: candidatesTable,
      job: jobsTable,
      stage: stagesTable,
    })
    .from(applicationsTable)
    .innerJoin(
      candidatesTable,
      eq(applicationsTable.candidateId, candidatesTable.id),
    )
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .innerJoin(stagesTable, eq(applicationsTable.stageId, stagesTable.id))
    .where(eq(applicationsTable.id, applicationId))
    .limit(1);
  return row ?? null;
}

router.get("/applications/:applicationId", async (req, res) => {
  const { applicationId } = GetApplicationParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const row = await loadApplicationView(applicationId);
  if (!row) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  res.json(
    GetApplicationResponse.parse({
      id: row.app.id,
      jobId: row.app.jobId,
      candidateId: row.app.candidateId,
      stageId: row.app.stageId,
      source: row.app.source,
      status: row.app.status,
      rating: row.app.rating,
      aiScore: row.app.aiScore,
      aiSummary: row.app.aiSummary,
      aiBreakdown: row.app.aiBreakdown ?? null,
      screeningFlag: row.app.screeningFlag ?? null,
      appliedAt: iso(row.app.appliedAt),
      position: row.app.position,
      candidate: serializeCandidate(row.candidate),
      job: {
        id: row.job.id,
        companyId: row.job.companyId,
        title: row.job.title,
        department: row.job.department,
        location: row.job.location,
        employmentType: row.job.employmentType,
        description: row.job.description,
        requirements: row.job.requirements,
        status: row.job.status,
        position: row.job.position,
        candidateCount: 0,
        createdAt: iso(row.job.createdAt),
      },
      stage: {
        id: row.stage.id,
        jobId: row.stage.jobId,
        name: row.stage.name,
        position: row.stage.position,
        color: row.stage.color,
        isFinal: row.stage.isFinal === 1,
      },
    }),
  );
});

router.patch("/applications/:applicationId", async (req, res) => {
  const { applicationId } = UpdateApplicationParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = UpdateApplicationBody.parse(req.body);

  const [prev] = await db
    .select()
    .from(applicationsTable)
    .where(eq(applicationsTable.id, applicationId))
    .limit(1);
  if (!prev) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const movingStage =
    body.stageId !== undefined && body.stageId !== prev.stageId;
  if (movingStage) {
    const [stage] = await db
      .select({ jobId: stagesTable.jobId })
      .from(stagesTable)
      .where(eq(stagesTable.id, body.stageId!))
      .limit(1);
    if (!stage || stage.jobId !== prev.jobId) {
      res.status(400).json({ error: "Stage does not belong to this job" });
      return;
    }
  }

  // When a card moves to a different stage, drop it at the top of the target
  // stage so it doesn't inherit a stale position from its old column.
  let newPosition: number | undefined;
  if (movingStage) {
    const [{ minPosition }] = await db
      .select({
        minPosition: sql<number>`COALESCE(MIN(${applicationsTable.position}), 0)`,
      })
      .from(applicationsTable)
      .where(eq(applicationsTable.stageId, body.stageId!));
    newPosition = Number(minPosition) - 1;
  }

  const [app] = await db
    .update(applicationsTable)
    .set({
      ...(body.stageId !== undefined ? { stageId: body.stageId } : {}),
      ...(newPosition !== undefined ? { position: newPosition } : {}),
      ...(body.status !== undefined
        ? { status: body.status as typeof applicationsTable.$inferSelect.status }
        : {}),
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
      ...(body.source !== undefined
        ? { source: body.source as typeof applicationsTable.$inferSelect.source }
        : {}),
    })
    .where(eq(applicationsTable.id, applicationId))
    .returning();

  const [candidate] = await db
    .select()
    .from(candidatesTable)
    .where(eq(candidatesTable.id, app.candidateId))
    .limit(1);
  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, app.jobId))
    .limit(1);

  if (body.stageId !== undefined && body.stageId !== prev.stageId) {
    const [stage] = await db
      .select()
      .from(stagesTable)
      .where(eq(stagesTable.id, body.stageId))
      .limit(1);
    if (candidate && stage && job) {
      await db.insert(activityTable).values({
        companyId: job.companyId,
        type: "stage_moved",
        message: `${candidate.firstName} ${candidate.lastName} moved to ${stage.name}`,
        actorId: member.userId,
      });
      if (candidate.email && stage.notifyOnMove === 1) {
        const subject = `Update on your application for ${job.title}`;
        const emailBody = `Hello ${candidate.firstName},\n\nYour application for ${job.title} has progressed to the "${stage.name}" stage. We will be in touch with next steps.\n\nBest regards,\nThe Hiring Team`;
        const delivery = await sendCandidateEmail({
          to: candidate.email,
          subject,
          body: emailBody,
        });
        await db.insert(emailsTable).values({
          applicationId,
          subject,
          body: emailBody,
          type: "status_change",
          status: delivery.ok ? "sent" : "failed",
          toEmail: candidate.email,
          error: delivery.ok ? null : delivery.error,
        });
      }
    }
  }

  res.json(
    UpdateApplicationResponse.parse(
      serializeApplication(app, candidate ?? null, job?.title ?? null),
    ),
  );
});

router.delete("/applications/:applicationId", async (req, res) => {
  const { applicationId } = DeleteApplicationParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  await db.delete(applicationsTable).where(eq(applicationsTable.id, applicationId));
  res.status(204).end();
});

router.post("/applications/:applicationId/analyze", async (req, res) => {
  const { applicationId } = AnalyzeApplicationParams.parse(req.params);
  const { force = false } = AnalyzeApplicationBody.parse(req.body ?? {});
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const row = await loadApplicationView(applicationId);
  if (!row) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const [latestResume] = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.candidateId, row.candidate.id))
    .orderBy(sql`${resumesTable.version} DESC`)
    .limit(1);

  const candidateProfile = [
    `Name: ${row.candidate.firstName} ${row.candidate.lastName}`,
    row.candidate.currentTitle ? `Current title: ${row.candidate.currentTitle}` : "",
    row.candidate.currentCompany
      ? `Current company: ${row.candidate.currentCompany}`
      : "",
    row.candidate.location ? `Location: ${row.candidate.location}` : "",
    latestResume?.content ? `Resume:\n${latestResume.content}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const jobProfile = [
    `Job title: ${row.job.title}`,
    row.job.department ? `Department: ${row.job.department}` : "",
    row.job.location ? `Location: ${row.job.location}` : "",
    row.job.description ? `Description:\n${row.job.description}` : "",
    row.job.requirements ? `Requirements:\n${row.job.requirements}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // Stable fingerprint of the exact inputs that feed the analysis. If it matches
  // the stored fingerprint and a prior analysis exists, the stored result is
  // still valid and can be reused without calling the model again.
  const inputFingerprint = createHash("sha256")
    .update(`JOB:\n${jobProfile}\n\nCANDIDATE:\n${candidateProfile}`)
    .digest("hex");

  const hasStoredAnalysis =
    row.app.aiScore != null &&
    row.app.aiSummary != null &&
    row.app.aiBreakdown != null;

  if (
    !force &&
    hasStoredAnalysis &&
    row.app.aiInputFingerprint === inputFingerprint
  ) {
    res.json(
      AnalyzeApplicationResponse.parse(
        serializeApplication(row.app, row.candidate, row.job.title),
      ),
    );
    return;
  }

  let aiScore: number;
  let aiSummary: string;
  let aiBreakdown: AiBreakdown;
  let screeningFlag: "recommended" | "review" | "unlikely";

  try {
    const parsed = await jsonCompletion<{
      score?: number;
      summary?: string;
      skillsMatch?: number;
      experienceMatch?: number;
      strengths?: unknown;
      gaps?: unknown;
      recommendation?: string;
      screeningFlag?: string;
    }>(
      [
        "You are an expert technical recruiter evaluating how well a candidate matches a job.",
        "Score strictly and consistently using this fixed rubric so identical inputs always produce the same result:",
        "- score / skillsMatch / experienceMatch are integers 0-100.",
        "- 85-100 = excellent fit (meets/exceeds nearly all core requirements).",
        "- 70-84 = strong fit (meets most core requirements, minor gaps).",
        "- 45-69 = partial fit (meets some requirements, notable gaps).",
        "- 20-44 = weak fit (few requirements met).",
        "- 0-19 = no meaningful fit.",
        "- score reflects overall fit; skillsMatch reflects required skills/tech coverage; experienceMatch reflects seniority and years/domain relevance.",
        "- recommendation maps from score: >=85 strong_hire, 70-84 hire, 45-69 maybe, <45 no_hire.",
        "- screeningFlag maps from score: >=70 recommended, 45-69 review, <45 unlikely.",
        "- Base every judgment ONLY on the provided job and candidate text. Do not invent facts. If information is missing, treat the requirement as unmet rather than assuming.",
        "- When torn between two adjacent bands, choose the lower band (conservative tie-breaking).",
        "- Keep strengths and gaps as short, concrete, deduplicated phrases in order of importance.",
        'Respond ONLY with a compact JSON object (no markdown fences) of the form {"score": <int 0-100>, "summary": "<2-4 sentence assessment>", "skillsMatch": <int 0-100>, "experienceMatch": <int 0-100>, "strengths": ["<short strength>", ...], "gaps": ["<short gap>", ...], "recommendation": "<one of: strong_hire, hire, maybe, no_hire>", "screeningFlag": "<one of: recommended, review, unlikely>"}.',
        "Always provide a non-empty summary, at least one strength, at least one gap, and a recommendation.",
      ].join("\n"),
      `JOB:\n${jobProfile}\n\nCANDIDATE:\n${candidateProfile}`,
      { deterministic: true },
    );

    const summary = typeof parsed.summary === "string" ? parsed.summary.trim() : "";
    const strengths = asStringArray(parsed.strengths);
    const gaps = asStringArray(parsed.gaps);
    const recommendation =
      typeof parsed.recommendation === "string" && parsed.recommendation.trim()
        ? parsed.recommendation.trim()
        : "";

    if (!summary || strengths.length === 0 || !recommendation) {
      throw new AiError("AI analysis was incomplete");
    }

    aiScore = clampScore(parsed.score, 0);
    aiSummary = summary;
    aiBreakdown = {
      skillsMatch: clampScore(parsed.skillsMatch, aiScore),
      experienceMatch: clampScore(parsed.experienceMatch, aiScore),
      strengths,
      gaps,
      recommendation,
    };
    const flag = typeof parsed.screeningFlag === "string"
      ? parsed.screeningFlag.trim()
      : "";
    screeningFlag =
      flag === "recommended" || flag === "review" || flag === "unlikely"
        ? flag
        : aiScore >= 70
          ? "recommended"
          : aiScore >= 45
            ? "review"
            : "unlikely";
  } catch (err) {
    req.log.error({ err }, "AI analysis failed");
    res
      .status(aiErrorStatus(err))
      .json({ error: aiUnavailableMessage("AI analysis", err) });
    return;
  }

  const [app] = await db
    .update(applicationsTable)
    .set({
      aiScore,
      aiSummary,
      aiBreakdown,
      screeningFlag,
      aiInputFingerprint: inputFingerprint,
    })
    .where(eq(applicationsTable.id, applicationId))
    .returning();

  await db.insert(activityTable).values({
    companyId: row.job.companyId,
    type: "ai_analysis",
    message: `AI analysis run for ${row.candidate.firstName} ${row.candidate.lastName} (score ${aiScore})`,
    actorId: member.userId,
  });

  res.json(
    AnalyzeApplicationResponse.parse(
      serializeApplication(app, row.candidate, row.job.title),
    ),
  );
});

router.post("/applications/:applicationId/draft-email", async (req, res) => {
  const { applicationId } = DraftEmailParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = DraftEmailBody.parse(req.body);
  const kind = body.kind === "status_change" ? "status_change" : "outreach";

  const row = await loadApplicationView(applicationId);
  if (!row) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const context = [
    `Candidate: ${row.candidate.firstName} ${row.candidate.lastName}`,
    row.candidate.currentTitle ? `Current title: ${row.candidate.currentTitle}` : "",
    `Job: ${row.job.title}`,
    row.job.department ? `Department: ${row.job.department}` : "",
    `Current stage: ${row.stage.name}`,
    row.app.aiSummary ? `AI assessment: ${row.app.aiSummary}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const intent =
    kind === "status_change"
      ? `Write a warm, professional email notifying the candidate that their application has moved to the "${row.stage.name}" stage, with a clear sense of next steps.`
      : "Write a warm, professional outreach email inviting the candidate to engage with this opportunity and continue the conversation.";

  let draft: { subject: string; body: string };
  try {
    const parsed = await jsonCompletion<{ subject?: string; body?: string }>(
      `You are a recruiting coordinator writing candidate emails. ${intent} Respond ONLY with a compact JSON object (no markdown fences) of the form {"subject": "<subject line>", "body": "<email body, plain text with line breaks, signed 'The Hiring Team'>"}. Do not invent specific dates, salaries, or commitments.`,
      context,
    );
    const subject = typeof parsed.subject === "string" ? parsed.subject.trim() : "";
    const emailBody = typeof parsed.body === "string" ? parsed.body.trim() : "";
    if (!subject || !emailBody) {
      throw new AiError("AI returned an incomplete email draft");
    }
    draft = { subject, body: emailBody };
  } catch (err) {
    req.log.error({ err }, "AI email draft failed");
    res
      .status(aiErrorStatus(err))
      .json({ error: aiUnavailableMessage("AI email drafting", err) });
    return;
  }

  res.json(DraftEmailResponse.parse(draft));
});

router.post("/applications/:applicationId/feedback-summary", async (req, res) => {
  const { applicationId } = SummarizeFeedbackParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const row = await loadApplicationView(applicationId);
  if (!row) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const feedbackRows = await db
    .select({
      fb: feedbackTable,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    })
    .from(feedbackTable)
    .leftJoin(usersTable, eq(feedbackTable.authorId, usersTable.id))
    .where(eq(feedbackTable.applicationId, applicationId));

  const interviewRows = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.applicationId, applicationId));

  if (feedbackRows.length === 0 && interviewRows.length === 0) {
    res.status(400).json({
      error: "No feedback or interview notes to summarize yet",
    });
    return;
  }

  const feedbackText = feedbackRows
    .map((r) => {
      const author =
        [r.firstName, r.lastName].filter(Boolean).join(" ") || "Reviewer";
      return `- ${author} (rating ${r.fb.rating ?? "n/a"}/5, recommendation: ${r.fb.recommendation}): ${r.fb.comment ?? "(no comment)"}`;
    })
    .join("\n");

  const interviewText = interviewRows
    .map((i) => {
      const who = i.interviewerName ? ` by ${i.interviewerName}` : "";
      return `- ${i.type} interview${who} (${i.status}): ${i.notes ?? "(no notes)"}`;
    })
    .join("\n");

  const context = [
    `Candidate: ${row.candidate.firstName} ${row.candidate.lastName} for ${row.job.title}`,
    feedbackText ? `FEEDBACK:\n${feedbackText}` : "",
    interviewText ? `INTERVIEW NOTES:\n${interviewText}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  let summary: {
    summary: string;
    consensus: string;
    themes: string[];
    disagreements: string[];
  };
  try {
    const parsed = await jsonCompletion<{
      summary?: string;
      consensus?: string;
      themes?: unknown;
      disagreements?: unknown;
    }>(
      'You are a hiring manager synthesizing interviewer feedback. Respond ONLY with a compact JSON object (no markdown fences) of the form {"summary": "<2-4 sentence synthesis>", "consensus": "<one of: hire, no_hire, maybe, mixed>", "themes": ["<recurring theme>", ...], "disagreements": ["<point of disagreement>", ...]}. Use an empty array for disagreements only if reviewers genuinely agree. Always provide a non-empty summary and consensus.',
      context,
    );
    const text = typeof parsed.summary === "string" ? parsed.summary.trim() : "";
    const consensus =
      typeof parsed.consensus === "string" && parsed.consensus.trim()
        ? parsed.consensus.trim()
        : "";
    if (!text || !consensus) {
      throw new AiError("AI returned an incomplete summary");
    }
    summary = {
      summary: text,
      consensus,
      themes: asStringArray(parsed.themes),
      disagreements: asStringArray(parsed.disagreements),
    };
  } catch (err) {
    req.log.error({ err }, "AI feedback summary failed");
    res
      .status(aiErrorStatus(err))
      .json({ error: aiUnavailableMessage("AI feedback summary", err) });
    return;
  }

  await db.insert(activityTable).values({
    companyId: row.job.companyId,
    type: "ai_analysis",
    message: `AI feedback summary generated for ${row.candidate.firstName} ${row.candidate.lastName}`,
    actorId: member.userId,
  });

  res.json(SummarizeFeedbackResponse.parse(summary));
});

router.get("/applications/:applicationId/notes", async (req, res) => {
  const { applicationId } = ListNotesParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const rows = await db
    .select({
      note: notesTable,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(notesTable)
    .leftJoin(usersTable, eq(notesTable.authorId, usersTable.id))
    .where(eq(notesTable.applicationId, applicationId))
    .orderBy(sql`${notesTable.createdAt} DESC`);

  res.json(
    ListNotesResponse.parse(
      rows.map((r) => ({
        id: r.note.id,
        applicationId: r.note.applicationId,
        body: r.note.body,
        authorId: r.note.authorId,
        authorName: [r.firstName, r.lastName].filter(Boolean).join(" ") || null,
        authorImageUrl: r.profileImageUrl,
        createdAt: iso(r.note.createdAt),
      })),
    ),
  );
});

router.post("/applications/:applicationId/notes", async (req, res) => {
  const { applicationId } = CreateNoteParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = CreateNoteBody.parse(req.body);

  const [note] = await db
    .insert(notesTable)
    .values({ applicationId, authorId: member.userId, body: body.body })
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, member.userId))
    .limit(1);

  res.status(201).json(
    CreateNoteResponse.parse({
      id: note.id,
      applicationId: note.applicationId,
      body: note.body,
      authorId: note.authorId,
      authorName:
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") || null,
      authorImageUrl: user?.profileImageUrl ?? null,
      createdAt: iso(note.createdAt),
    }),
  );
});

function serializeInterview(i: typeof interviewsTable.$inferSelect) {
  return {
    id: i.id,
    applicationId: i.applicationId,
    scheduledAt: iso(i.scheduledAt),
    type: i.type,
    status: i.status,
    location: i.location,
    interviewerName: i.interviewerName,
    notes: i.notes,
    createdAt: null,
  };
}

router.get("/applications/:applicationId/interviews", async (req, res) => {
  const { applicationId } = ListInterviewsParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const rows = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.applicationId, applicationId))
    .orderBy(sql`${interviewsTable.scheduledAt} DESC`);

  res.json(ListInterviewsResponse.parse(rows.map(serializeInterview)));
});

router.post("/applications/:applicationId/interviews", async (req, res) => {
  const { applicationId } = CreateInterviewParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = CreateInterviewBody.parse(req.body);

  const [interview] = await db
    .insert(interviewsTable)
    .values({
      applicationId,
      scheduledAt: new Date(body.scheduledAt),
      type: body.type as typeof interviewsTable.$inferSelect.type,
      status:
        (body.status as typeof interviewsTable.$inferSelect.status) ??
        "scheduled",
      location: body.location,
      interviewerName: body.interviewerName,
      notes: body.notes,
    })
    .returning();

  res
    .status(201)
    .json(CreateInterviewResponse.parse(serializeInterview(interview)));
});

router.patch("/interviews/:interviewId", async (req, res) => {
  const { interviewId } = UpdateInterviewParams.parse(req.params);
  const [existing] = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.id, interviewId))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }
  const ctx = await companyIdForApplication(existing.applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = UpdateInterviewBody.parse(req.body);

  const [interview] = await db
    .update(interviewsTable)
    .set({
      ...(body.scheduledAt !== undefined
        ? { scheduledAt: new Date(body.scheduledAt) }
        : {}),
      ...(body.type !== undefined
        ? { type: body.type as typeof interviewsTable.$inferSelect.type }
        : {}),
      ...(body.status !== undefined
        ? { status: body.status as typeof interviewsTable.$inferSelect.status }
        : {}),
      ...(body.location !== undefined ? { location: body.location } : {}),
      ...(body.interviewerName !== undefined
        ? { interviewerName: body.interviewerName }
        : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
    })
    .where(eq(interviewsTable.id, interviewId))
    .returning();

  res.json(UpdateInterviewResponse.parse(serializeInterview(interview)));
});

router.get("/applications/:applicationId/feedback", async (req, res) => {
  const { applicationId } = ListFeedbackParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const rows = await db
    .select({
      fb: feedbackTable,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(feedbackTable)
    .leftJoin(usersTable, eq(feedbackTable.authorId, usersTable.id))
    .where(eq(feedbackTable.applicationId, applicationId))
    .orderBy(sql`${feedbackTable.createdAt} DESC`);

  res.json(
    ListFeedbackResponse.parse(
      rows.map((r) => ({
        id: r.fb.id,
        applicationId: r.fb.applicationId,
        rating: r.fb.rating,
        recommendation: r.fb.recommendation,
        comment: r.fb.comment,
        authorId: r.fb.authorId,
        authorName: [r.firstName, r.lastName].filter(Boolean).join(" ") || null,
        authorImageUrl: r.profileImageUrl,
        createdAt: iso(r.fb.createdAt),
      })),
    ),
  );
});

router.post("/applications/:applicationId/feedback", async (req, res) => {
  const { applicationId } = CreateFeedbackParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = CreateFeedbackBody.parse(req.body);

  const [fb] = await db
    .insert(feedbackTable)
    .values({
      applicationId,
      authorId: member.userId,
      rating: body.rating ?? 3,
      recommendation:
        body.recommendation as typeof feedbackTable.$inferSelect.recommendation,
      comment: body.comment,
    })
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, member.userId))
    .limit(1);

  res.status(201).json(
    CreateFeedbackResponse.parse({
      id: fb.id,
      applicationId: fb.applicationId,
      rating: fb.rating,
      recommendation: fb.recommendation,
      comment: fb.comment,
      authorId: fb.authorId,
      authorName:
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") || null,
      authorImageUrl: user?.profileImageUrl ?? null,
      createdAt: iso(fb.createdAt),
    }),
  );
});

function serializeEmail(e: typeof emailsTable.$inferSelect) {
  return {
    id: e.id,
    applicationId: e.applicationId,
    subject: e.subject,
    body: e.body,
    type: e.type,
    status: e.status,
    toEmail: e.toEmail,
    error: e.error,
    createdAt: iso(e.createdAt),
  };
}

router.get("/applications/:applicationId/emails", async (req, res) => {
  const { applicationId } = ListEmailsParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;

  const rows = await db
    .select()
    .from(emailsTable)
    .where(eq(emailsTable.applicationId, applicationId))
    .orderBy(sql`${emailsTable.createdAt} DESC`);

  res.json(ListEmailsResponse.parse(rows.map(serializeEmail)));
});

router.post("/applications/:applicationId/emails", async (req, res) => {
  const { applicationId } = SendEmailParams.parse(req.params);
  const ctx = await companyIdForApplication(applicationId);
  const member = await requireMember(req, res, ctx?.companyId);
  if (!member) return;
  const body = SendEmailBody.parse(req.body);

  const row = await loadApplicationView(applicationId);
  if (!row) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  if (!row.candidate.email) {
    res.status(400).json({ error: "Candidate has no email address" });
    return;
  }

  const delivery = await sendCandidateEmail({
    to: row.candidate.email,
    subject: body.subject,
    body: body.body,
  });

  const [email] = await db
    .insert(emailsTable)
    .values({
      applicationId,
      subject: body.subject,
      body: body.body,
      type: "manual",
      status: delivery.ok ? "sent" : "failed",
      toEmail: row.candidate.email,
      error: delivery.ok ? null : delivery.error,
    })
    .returning();

  if (delivery.ok) {
    await db.insert(activityTable).values({
      companyId: row.job.companyId,
      type: "email_sent",
      message: `Email sent to ${row.candidate.firstName} ${row.candidate.lastName}`,
      actorId: member.userId,
    });
  }

  res.status(201).json(SendEmailResponse.parse(serializeEmail(email)));
});

export default router;
