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
import { and, eq, isNull, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  ListJobApplicationsParams,
  ListJobApplicationsResponse,
  CreateApplicationBody,
  CreateApplicationResponse,
  GetApplicationParams,
  GetApplicationResponse,
  UpdateApplicationParams,
  UpdateApplicationBody,
  UpdateApplicationResponse,
  DeleteApplicationParams,
  AnalyzeApplicationParams,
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
    appliedAt: iso(app.appliedAt),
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
    .orderBy(sql`${applicationsTable.appliedAt} DESC`);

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

  const [app] = await db
    .insert(applicationsTable)
    .values({
      jobId: body.jobId,
      candidateId: body.candidateId,
      stageId,
      source: (body.source as typeof applicationsTable.$inferSelect.source) ??
        "portal",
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
      appliedAt: iso(row.app.appliedAt),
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

  if (body.stageId !== undefined && body.stageId !== prev.stageId) {
    const [stage] = await db
      .select({ jobId: stagesTable.jobId })
      .from(stagesTable)
      .where(eq(stagesTable.id, body.stageId))
      .limit(1);
    if (!stage || stage.jobId !== prev.jobId) {
      res.status(400).json({ error: "Stage does not belong to this job" });
      return;
    }
  }

  const [app] = await db
    .update(applicationsTable)
    .set({
      ...(body.stageId !== undefined ? { stageId: body.stageId } : {}),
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

  let aiScore = row.app.aiScore ?? 0;
  let aiSummary = row.app.aiSummary ?? "";

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content:
            "You are an expert technical recruiter. Evaluate how well a candidate matches a job. Respond ONLY with a compact JSON object of the form {\"score\": <integer 0-100>, \"summary\": \"<2-4 sentence assessment covering strengths, gaps, and a recommendation>\"}. Do not include markdown fences.",
        },
        {
          role: "user",
          content: `JOB:\n${jobProfile}\n\nCANDIDATE:\n${candidateProfile}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "";
    const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned) as { score?: number; summary?: string };
    if (typeof parsed.score === "number") {
      aiScore = Math.max(0, Math.min(100, Math.round(parsed.score)));
    }
    if (typeof parsed.summary === "string") {
      aiSummary = parsed.summary;
    }
  } catch (err) {
    req.log.error({ err }, "AI analysis failed");
    res.status(502).json({ error: "AI analysis is temporarily unavailable" });
    return;
  }

  const [app] = await db
    .update(applicationsTable)
    .set({ aiScore, aiSummary })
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
