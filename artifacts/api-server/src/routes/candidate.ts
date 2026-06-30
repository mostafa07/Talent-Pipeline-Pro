import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  candidateAccountsTable,
  candidatesTable,
  resumesTable,
  applicationsTable,
  jobsTable,
  stagesTable,
  companiesTable,
  interviewsTable,
  activityTable,
} from "@workspace/db";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import {
  CandidateSignupBody,
  CandidateSignupResponse,
  CandidateLoginBody,
  CandidateLoginResponse,
  CandidateLogoutResponse,
  GetCandidateAccountResponse,
  GetCandidateProfileResponse,
  UpdateCandidateProfileBody,
  UpdateCandidateProfileResponse,
  ListCandidateApplicationsResponse,
  ApplyToJobBody,
  ApplyToJobResponse,
  GetCandidateApplicationParams,
  GetCandidateApplicationResponse,
  WithdrawCandidateApplicationParams,
  WithdrawCandidateApplicationResponse,
  ListCandidateResumesResponse,
  UploadCandidateResumeBody,
  UploadCandidateResumeResponse,
  ListCandidateJobsQueryParams,
  ListCandidateJobsResponse,
} from "@workspace/api-zod";
import { iso } from "../lib/ats";
import {
  clearCandidateCookie,
  createCandidateSession,
  getCandidateSession,
  getCandidateSessionId,
  hashPassword,
  requireCandidate,
  setCandidateCookie,
  verifyPassword,
} from "../lib/candidate-auth";

const router: IRouter = Router();

type AccountRow = typeof candidateAccountsTable.$inferSelect;
type ResumeRow = typeof resumesTable.$inferSelect;

function serializeAccount(a: AccountRow) {
  return {
    id: a.id,
    email: a.email,
    firstName: a.firstName,
    lastName: a.lastName,
    phone: a.phone,
    currentTitle: a.currentTitle,
    currentCompany: a.currentCompany,
    location: a.location,
    linkedinUrl: a.linkedinUrl,
    createdAt: iso(a.createdAt),
  };
}

function serializeResume(r: ResumeRow) {
  return {
    id: r.id,
    candidateId: r.candidateId,
    fileName: r.fileName,
    fileUrl: r.fileUrl,
    content: r.content,
    version: r.version,
    createdAt: iso(r.createdAt),
  };
}

async function linkedCandidateIds(email: string): Promise<number[]> {
  const rows = await db
    .select({ id: candidatesTable.id })
    .from(candidatesTable)
    .where(sql`lower(${candidatesTable.email}) = ${email.toLowerCase()}`);
  return rows.map((r) => r.id);
}

router.post("/candidate/auth/signup", async (req, res) => {
  const body = CandidateSignupBody.parse(req.body);
  const email = body.email.trim().toLowerCase();

  const [existing] = await db
    .select()
    .from(candidateAccountsTable)
    .where(eq(candidateAccountsTable.email, email))
    .limit(1);
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }

  const [account] = await db
    .insert(candidateAccountsTable)
    .values({
      email,
      passwordHash: hashPassword(body.password),
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
    })
    .returning();

  const sid = await createCandidateSession(account.id);
  setCandidateCookie(res, sid);

  res.status(201).json(CandidateSignupResponse.parse(serializeAccount(account)));
});

router.post("/candidate/auth/login", async (req, res) => {
  const body = CandidateLoginBody.parse(req.body);
  const email = body.email.trim().toLowerCase();

  const [account] = await db
    .select()
    .from(candidateAccountsTable)
    .where(eq(candidateAccountsTable.email, email))
    .limit(1);

  if (!account || !verifyPassword(body.password, account.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const sid = await createCandidateSession(account.id);
  setCandidateCookie(res, sid);

  res.json(CandidateLoginResponse.parse(serializeAccount(account)));
});

router.post("/candidate/auth/logout", async (req, res) => {
  const sid = getCandidateSessionId(req);
  await clearCandidateCookie(res, sid);
  res.json(CandidateLogoutResponse.parse({ success: true }));
});

router.get("/candidate/auth/me", async (req, res) => {
  const sid = getCandidateSessionId(req);
  if (!sid) {
    res.json(GetCandidateAccountResponse.parse({ account: null }));
    return;
  }
  const session = await getCandidateSession(sid);
  if (!session) {
    res.json(GetCandidateAccountResponse.parse({ account: null }));
    return;
  }
  const [account] = await db
    .select()
    .from(candidateAccountsTable)
    .where(eq(candidateAccountsTable.id, session.candidateAccountId))
    .limit(1);
  res.json(
    GetCandidateAccountResponse.parse({
      account: account ? serializeAccount(account) : null,
    }),
  );
});

router.get("/candidate/profile", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;
  res.json(GetCandidateProfileResponse.parse(serializeAccount(account)));
});

router.patch("/candidate/profile", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;
  const body = UpdateCandidateProfileBody.parse(req.body);

  const fields = {
    ...(body.phone !== undefined ? { phone: body.phone } : {}),
    ...(body.currentTitle !== undefined
      ? { currentTitle: body.currentTitle }
      : {}),
    ...(body.currentCompany !== undefined
      ? { currentCompany: body.currentCompany }
      : {}),
    ...(body.location !== undefined ? { location: body.location } : {}),
    ...(body.linkedinUrl !== undefined ? { linkedinUrl: body.linkedinUrl } : {}),
  };

  const [updated] = await db
    .update(candidateAccountsTable)
    .set({ ...fields, updatedAt: new Date() })
    .where(eq(candidateAccountsTable.id, account.id))
    .returning();

  const ids = await linkedCandidateIds(account.email);
  if (ids.length > 0 && Object.keys(fields).length > 0) {
    await db
      .update(candidatesTable)
      .set(fields)
      .where(inArray(candidatesTable.id, ids));
  }

  res.json(UpdateCandidateProfileResponse.parse(serializeAccount(updated)));
});

router.get("/candidate/applications", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;

  const ids = await linkedCandidateIds(account.email);
  if (ids.length === 0) {
    res.json(ListCandidateApplicationsResponse.parse([]));
    return;
  }

  const rows = await db
    .select({
      app: applicationsTable,
      jobTitle: jobsTable.title,
      companyId: companiesTable.id,
      companyName: companiesTable.name,
      stageName: stagesTable.name,
      isFinal: stagesTable.isFinal,
    })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .innerJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
    .leftJoin(stagesTable, eq(applicationsTable.stageId, stagesTable.id))
    .where(inArray(applicationsTable.candidateId, ids))
    .orderBy(desc(applicationsTable.appliedAt));

  res.json(
    ListCandidateApplicationsResponse.parse(
      rows.map((r) => ({
        id: r.app.id,
        jobId: r.app.jobId,
        status: r.app.status,
        source: r.app.source,
        appliedAt: iso(r.app.appliedAt),
        jobTitle: r.jobTitle,
        companyId: r.companyId,
        companyName: r.companyName,
        stageName: r.stageName ?? null,
        isFinalStage: r.isFinal != null ? r.isFinal === 1 : null,
      })),
    ),
  );
});

router.post("/candidate/applications", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;
  const body = ApplyToJobBody.parse(req.body);

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.id, body.jobId))
    .limit(1);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  if (job.status !== "open") {
    res.status(400).json({ error: "This job is not accepting applications" });
    return;
  }

  const [firstStage] = await db
    .select()
    .from(stagesTable)
    .where(eq(stagesTable.jobId, job.id))
    .orderBy(asc(stagesTable.position))
    .limit(1);
  if (!firstStage) {
    res
      .status(400)
      .json({ error: "This job has no pipeline configured yet" });
    return;
  }

  const linkedIds = await linkedCandidateIds(account.email);

  let [candidateRecord] = linkedIds.length
    ? await db
        .select()
        .from(candidatesTable)
        .where(
          and(
            eq(candidatesTable.companyId, job.companyId),
            inArray(candidatesTable.id, linkedIds),
          ),
        )
        .limit(1)
    : [];

  if (!candidateRecord) {
    [candidateRecord] = await db
      .insert(candidatesTable)
      .values({
        companyId: job.companyId,
        firstName: account.firstName,
        lastName: account.lastName,
        email: account.email,
        phone: account.phone,
        currentTitle: account.currentTitle,
        currentCompany: account.currentCompany,
        location: account.location,
        linkedinUrl: account.linkedinUrl,
      })
      .returning();

    // Carry the latest resume over to the new company record, if any exists.
    if (linkedIds.length > 0) {
      const [latestResume] = await db
        .select()
        .from(resumesTable)
        .where(inArray(resumesTable.candidateId, linkedIds))
        .orderBy(desc(resumesTable.createdAt))
        .limit(1);
      if (latestResume) {
        await db.insert(resumesTable).values({
          candidateId: candidateRecord.id,
          fileName: latestResume.fileName,
          fileUrl: latestResume.fileUrl,
          content: latestResume.content,
          version: 1,
        });
      }
    }
  }

  const [existingApp] = await db
    .select()
    .from(applicationsTable)
    .where(
      and(
        eq(applicationsTable.jobId, job.id),
        eq(applicationsTable.candidateId, candidateRecord.id),
      ),
    )
    .limit(1);
  if (existingApp) {
    res.status(409).json({ error: "You have already applied to this job" });
    return;
  }

  const [application] = await db
    .insert(applicationsTable)
    .values({
      jobId: job.id,
      candidateId: candidateRecord.id,
      stageId: firstStage.id,
      source: "portal",
      status: "active",
    })
    .returning();

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, job.companyId))
    .limit(1);

  await db.insert(activityTable).values({
    companyId: job.companyId,
    type: "application_created",
    message: `${account.firstName} ${account.lastName} applied to ${job.title} via the candidate portal`,
  });

  res.status(201).json(
    ApplyToJobResponse.parse({
      id: application.id,
      jobId: application.jobId,
      status: application.status,
      source: application.source,
      appliedAt: iso(application.appliedAt),
      jobTitle: job.title,
      companyId: job.companyId,
      companyName: company?.name ?? null,
      stageName: firstStage.name,
      isFinalStage: firstStage.isFinal === 1,
    }),
  );
});

router.get("/candidate/applications/:applicationId", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;
  const { applicationId } = GetCandidateApplicationParams.parse(req.params);

  const ids = await linkedCandidateIds(account.email);
  const [row] = ids.length
    ? await db
        .select({
          app: applicationsTable,
          job: jobsTable,
          companyName: companiesTable.name,
          stageName: stagesTable.name,
          isFinal: stagesTable.isFinal,
        })
        .from(applicationsTable)
        .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
        .innerJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
        .leftJoin(stagesTable, eq(applicationsTable.stageId, stagesTable.id))
        .where(
          and(
            eq(applicationsTable.id, applicationId),
            inArray(applicationsTable.candidateId, ids),
          ),
        )
        .limit(1)
    : [];

  if (!row) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const interviews = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.applicationId, applicationId))
    .orderBy(desc(interviewsTable.scheduledAt));

  res.json(
    GetCandidateApplicationResponse.parse({
      id: row.app.id,
      jobId: row.app.jobId,
      status: row.app.status,
      source: row.app.source,
      appliedAt: iso(row.app.appliedAt),
      stageName: row.stageName ?? null,
      isFinalStage: row.isFinal != null ? row.isFinal === 1 : null,
      job: {
        id: row.job.id,
        companyId: row.job.companyId,
        companyName: row.companyName,
        title: row.job.title,
        department: row.job.department,
        location: row.job.location,
        employmentType: row.job.employmentType,
        description: row.job.description,
        requirements: row.job.requirements,
        status: row.job.status,
        createdAt: iso(row.job.createdAt),
      },
      interviews: interviews.map((i) => ({
        id: i.id,
        applicationId: i.applicationId,
        scheduledAt: iso(i.scheduledAt),
        type: i.type,
        status: i.status,
        location: i.location,
        interviewerName: i.interviewerName,
      })),
    }),
  );
});

router.post(
  "/candidate/applications/:applicationId/withdraw",
  async (req, res) => {
    const account = await requireCandidate(req, res);
    if (!account) return;
    const { applicationId } = WithdrawCandidateApplicationParams.parse(
      req.params,
    );

    const ids = await linkedCandidateIds(account.email);
    const [row] = ids.length
      ? await db
          .select({
            app: applicationsTable,
            jobTitle: jobsTable.title,
            companyId: companiesTable.id,
            companyName: companiesTable.name,
            stageName: stagesTable.name,
            isFinal: stagesTable.isFinal,
          })
          .from(applicationsTable)
          .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
          .innerJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
          .leftJoin(stagesTable, eq(applicationsTable.stageId, stagesTable.id))
          .where(
            and(
              eq(applicationsTable.id, applicationId),
              inArray(applicationsTable.candidateId, ids),
            ),
          )
          .limit(1)
      : [];

    if (!row) {
      res.status(404).json({ error: "Application not found" });
      return;
    }

    const [updated] = await db
      .update(applicationsTable)
      .set({ status: "withdrawn" })
      .where(eq(applicationsTable.id, applicationId))
      .returning();

    res.json(
      WithdrawCandidateApplicationResponse.parse({
        id: updated.id,
        jobId: updated.jobId,
        status: updated.status,
        source: updated.source,
        appliedAt: iso(updated.appliedAt),
        jobTitle: row.jobTitle,
        companyId: row.companyId,
        companyName: row.companyName,
        stageName: row.stageName ?? null,
        isFinalStage: row.isFinal != null ? row.isFinal === 1 : null,
      }),
    );
  },
);

router.get("/candidate/resumes", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;

  const ids = await linkedCandidateIds(account.email);
  if (ids.length === 0) {
    res.json(ListCandidateResumesResponse.parse([]));
    return;
  }

  const rows = await db
    .select()
    .from(resumesTable)
    .where(inArray(resumesTable.candidateId, ids))
    .orderBy(desc(resumesTable.createdAt), desc(resumesTable.version));

  res.json(ListCandidateResumesResponse.parse(rows.map(serializeResume)));
});

router.post("/candidate/resumes", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;
  const body = UploadCandidateResumeBody.parse(req.body);

  const ids = await linkedCandidateIds(account.email);
  if (ids.length === 0) {
    res.status(400).json({
      error: "Apply to a job before uploading a resume",
    });
    return;
  }

  let firstInserted: ResumeRow | null = null;
  for (const candidateId of ids) {
    const [{ maxVersion }] = await db
      .select({
        maxVersion: sql<number>`coalesce(max(${resumesTable.version}), 0)`,
      })
      .from(resumesTable)
      .where(eq(resumesTable.candidateId, candidateId));

    const [inserted] = await db
      .insert(resumesTable)
      .values({
        candidateId,
        fileName: body.fileName,
        fileUrl: body.fileUrl,
        content: body.content,
        version: Number(maxVersion) + 1,
      })
      .returning();
    if (!firstInserted) firstInserted = inserted;
  }

  res
    .status(201)
    .json(UploadCandidateResumeResponse.parse(serializeResume(firstInserted!)));
});

router.get("/candidate/jobs", async (req, res) => {
  const account = await requireCandidate(req, res);
  if (!account) return;
  const query = ListCandidateJobsQueryParams.parse(req.query);

  const conditions = [eq(jobsTable.status, "open")];
  if (query.companyId != null) {
    conditions.push(eq(jobsTable.companyId, query.companyId));
  }
  if (query.search) {
    const term = `%${query.search}%`;
    const searchCond = or(
      ilike(jobsTable.title, term),
      ilike(jobsTable.department, term),
      ilike(jobsTable.location, term),
    );
    if (searchCond) conditions.push(searchCond);
  }

  const rows = await db
    .select({ job: jobsTable, companyName: companiesTable.name })
    .from(jobsTable)
    .innerJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
    .where(and(...conditions))
    .orderBy(desc(jobsTable.createdAt));

  const ids = await linkedCandidateIds(account.email);
  let appliedJobIds = new Set<number>();
  if (ids.length > 0) {
    const apps = await db
      .select({ jobId: applicationsTable.jobId })
      .from(applicationsTable)
      .where(inArray(applicationsTable.candidateId, ids));
    appliedJobIds = new Set(apps.map((a) => a.jobId));
  }

  res.json(
    ListCandidateJobsResponse.parse(
      rows.map((r) => ({
        id: r.job.id,
        companyId: r.job.companyId,
        companyName: r.companyName,
        title: r.job.title,
        department: r.job.department,
        location: r.job.location,
        employmentType: r.job.employmentType,
        description: r.job.description,
        requirements: r.job.requirements,
        status: r.job.status,
        hasApplied: appliedJobIds.has(r.job.id),
        createdAt: iso(r.job.createdAt),
      })),
    ),
  );
});

export default router;
