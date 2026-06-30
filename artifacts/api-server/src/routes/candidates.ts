import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  candidatesTable,
  resumesTable,
  applicationsTable,
  jobsTable,
} from "@workspace/db";
import {
  and,
  eq,
  ilike,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import {
  ListCandidatesQueryParams,
  ListCandidatesResponse,
  CreateCandidateBody,
  CreateCandidateResponse,
  GetCandidateParams,
  GetCandidateResponse,
  UpdateCandidateParams,
  UpdateCandidateBody,
  UpdateCandidateResponse,
  DeleteCandidateParams,
  RestoreCandidateParams,
  RestoreCandidateResponse,
  PermanentlyDeleteCandidateParams,
  ListResumesParams,
  ListResumesResponse,
  CreateResumeParams,
  CreateResumeBody,
  CreateResumeResponse,
  ParseResumeParams,
  ParseResumeResponse,
} from "@workspace/api-zod";
import {
  companyIdForCandidate,
  findCandidateByEmail,
  iso,
  isoNullable,
  requireMember,
} from "../lib/ats";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { extractResumeText } from "../lib/resumeText";
import {
  jsonCompletion,
  asStringArray,
  aiUnavailableMessage,
  aiErrorStatus,
} from "../lib/ai";
import type { ParsedResume } from "@workspace/db";

const objectStorageService = new ObjectStorageService();

const router: IRouter = Router();

// Postgres unique_violation, raised when two candidates in the same company
// would share an email (case-insensitive), enforced by the
// candidates_company_email_lower_unique index.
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

function serializeCandidate(
  c: typeof candidatesTable.$inferSelect,
  screeningFlag: "recommended" | "review" | "unlikely" | null = null,
) {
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
    archivedAt: c.archivedAt ? iso(c.archivedAt) : null,
    createdAt: iso(c.createdAt),
    screeningFlag,
  };
}

function serializeResume(r: typeof resumesTable.$inferSelect) {
  return {
    id: r.id,
    candidateId: r.candidateId,
    fileName: r.fileName,
    fileUrl: r.fileUrl,
    content: r.content,
    version: r.version,
    parsedSkills: r.parsedSkills ?? null,
    parsedYearsExperience: r.parsedYearsExperience ?? null,
    parsedTitles: r.parsedTitles ?? null,
    parsedEducation: r.parsedEducation ?? null,
    parsedAt: isoNullable(r.parsedAt),
    createdAt: iso(r.createdAt),
  };
}

async function parseResumeContent(content: string): Promise<ParsedResume> {
  const parsed = await jsonCompletion<{
    skills?: unknown;
    yearsExperience?: unknown;
    titles?: unknown;
    education?: unknown;
  }>(
    'You are a resume parser. Extract structured fields from the resume text. Respond ONLY with a compact JSON object (no markdown fences) of the form {"skills": ["<skill>", ...], "yearsExperience": <number or null>, "titles": ["<job title>", ...], "education": ["<degree, institution>", ...]}. Use empty arrays when a field is absent and null for unknown years of experience.',
    content,
  );
  const years =
    typeof parsed.yearsExperience === "number" &&
    !Number.isNaN(parsed.yearsExperience)
      ? Math.max(0, Math.round(parsed.yearsExperience))
      : null;
  return {
    skills: asStringArray(parsed.skills),
    yearsExperience: years,
    titles: asStringArray(parsed.titles),
    education: asStringArray(parsed.education),
  };
}

router.get("/candidates", async (req, res) => {
  const query = ListCandidatesQueryParams.parse(req.query);
  const member = await requireMember(req, res, query.companyId);
  if (!member) return;

  const conditions = [
    eq(candidatesTable.companyId, query.companyId),
    query.archived === true
      ? isNotNull(candidatesTable.archivedAt)
      : isNull(candidatesTable.archivedAt),
  ];
  if (query.search) {
    const term = `%${query.search}%`;
    const search = or(
      ilike(candidatesTable.firstName, term),
      ilike(candidatesTable.lastName, term),
      ilike(candidatesTable.email, term),
      ilike(candidatesTable.currentTitle, term),
      ilike(candidatesTable.currentCompany, term),
    );
    if (search) conditions.push(search);
  }
  if (query.status === "hired") {
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM ${applicationsTable}
        WHERE ${applicationsTable.candidateId} = ${candidatesTable.id}
          AND ${applicationsTable.status} = 'hired'
      )`,
    );
  }

  const candidates = await db
    .select()
    .from(candidatesTable)
    .where(and(...conditions))
    .orderBy(sql`${candidatesTable.createdAt} DESC`);

  // Aggregate the best screening flag per candidate across their applications.
  // Ranking: recommended (1) is best, then review (2), then unlikely (3); the
  // lowest rank wins. Scoped to this company's candidates only, preserving
  // multi-tenant isolation.
  const flagByCandidate = new Map<
    number,
    "recommended" | "review" | "unlikely"
  >();
  const candidateIds = candidates.map((c) => c.id);
  if (candidateIds.length > 0) {
    const rankToFlag = {
      1: "recommended",
      2: "review",
      3: "unlikely",
    } as const;
    const flagRows = await db
      .select({
        candidateId: applicationsTable.candidateId,
        bestRank: sql<number>`MIN(CASE ${applicationsTable.screeningFlag}
          WHEN 'recommended' THEN 1
          WHEN 'review' THEN 2
          WHEN 'unlikely' THEN 3
          ELSE 4 END)`,
      })
      .from(applicationsTable)
      .where(
        and(
          inArray(applicationsTable.candidateId, candidateIds),
          isNotNull(applicationsTable.screeningFlag),
        ),
      )
      .groupBy(applicationsTable.candidateId);
    for (const row of flagRows) {
      const flag = rankToFlag[row.bestRank as 1 | 2 | 3];
      if (flag) flagByCandidate.set(row.candidateId, flag);
    }
  }

  res.json(
    ListCandidatesResponse.parse(
      candidates.map((c) =>
        serializeCandidate(c, flagByCandidate.get(c.id) ?? null),
      ),
    ),
  );
});

router.post("/candidates", async (req, res) => {
  const body = CreateCandidateBody.parse(req.body);
  const member = await requireMember(req, res, body.companyId);
  if (!member) return;

  if (body.email) {
    const existing = await findCandidateByEmail(body.companyId, body.email);
    if (existing) {
      res.status(409).json({
        error: `A candidate with the email "${body.email}" already exists in this workspace: ${existing.firstName} ${existing.lastName}.`,
        existingCandidateId: existing.id,
        existingCandidateName: `${existing.firstName} ${existing.lastName}`,
      });
      return;
    }
  }

  let candidate;
  try {
    [candidate] = await db
      .insert(candidatesTable)
      .values({
        companyId: body.companyId,
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone,
        currentTitle: body.currentTitle,
        currentCompany: body.currentCompany,
        location: body.location,
        linkedinUrl: body.linkedinUrl,
        avatarUrl: body.avatarUrl,
      })
      .returning();
  } catch (err) {
    // The DB constraint closes the check-then-insert race: a concurrent create
    // may have won between the lookup above and this insert.
    if (body.email && isUniqueViolation(err)) {
      const existing = await findCandidateByEmail(body.companyId, body.email);
      res.status(409).json({
        error: `A candidate with the email "${body.email}" already exists in this workspace${existing ? `: ${existing.firstName} ${existing.lastName}` : ""}.`,
        ...(existing
          ? {
              existingCandidateId: existing.id,
              existingCandidateName: `${existing.firstName} ${existing.lastName}`,
            }
          : {}),
      });
      return;
    }
    throw err;
  }

  res
    .status(201)
    .json(CreateCandidateResponse.parse(serializeCandidate(candidate)));
});

router.get("/candidates/:candidateId", async (req, res) => {
  const { candidateId } = GetCandidateParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [candidate] = await db
    .select()
    .from(candidatesTable)
    .where(eq(candidatesTable.id, candidateId))
    .limit(1);
  if (!candidate) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }

  const resumes = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.candidateId, candidateId))
    .orderBy(sql`${resumesTable.version} DESC`);

  const apps = await db
    .select({
      app: applicationsTable,
      jobTitle: jobsTable.title,
    })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(eq(applicationsTable.candidateId, candidateId))
    .orderBy(sql`${applicationsTable.appliedAt} DESC`);

  res.json(
    GetCandidateResponse.parse({
      ...serializeCandidate(candidate),
      resumes: resumes.map(serializeResume),
      applications: apps.map(({ app, jobTitle }) => ({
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
        candidate: serializeCandidate(candidate),
        jobTitle,
      })),
    }),
  );
});

router.patch("/candidates/:candidateId", async (req, res) => {
  const { candidateId } = UpdateCandidateParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  const body = UpdateCandidateBody.parse(req.body);

  if (body.email && companyId) {
    const existing = await findCandidateByEmail(
      companyId,
      body.email,
      candidateId,
    );
    if (existing) {
      res.status(409).json({
        error: `A candidate with the email "${body.email}" already exists in this workspace: ${existing.firstName} ${existing.lastName}.`,
        existingCandidateId: existing.id,
        existingCandidateName: `${existing.firstName} ${existing.lastName}`,
      });
      return;
    }
  }

  let candidate;
  try {
    [candidate] = await db
      .update(candidatesTable)
      .set({
        ...(body.firstName !== undefined ? { firstName: body.firstName } : {}),
        ...(body.lastName !== undefined ? { lastName: body.lastName } : {}),
        ...(body.email !== undefined ? { email: body.email } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.currentTitle !== undefined
          ? { currentTitle: body.currentTitle }
          : {}),
        ...(body.currentCompany !== undefined
          ? { currentCompany: body.currentCompany }
          : {}),
        ...(body.location !== undefined ? { location: body.location } : {}),
        ...(body.linkedinUrl !== undefined
          ? { linkedinUrl: body.linkedinUrl }
          : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
      })
      .where(eq(candidatesTable.id, candidateId))
      .returning();
  } catch (err) {
    // The DB constraint closes the check-then-update race for concurrent edits.
    if (body.email && companyId && isUniqueViolation(err)) {
      const existing = await findCandidateByEmail(
        companyId,
        body.email,
        candidateId,
      );
      res.status(409).json({
        error: `A candidate with the email "${body.email}" already exists in this workspace${existing ? `: ${existing.firstName} ${existing.lastName}` : ""}.`,
        ...(existing
          ? {
              existingCandidateId: existing.id,
              existingCandidateName: `${existing.firstName} ${existing.lastName}`,
            }
          : {}),
      });
      return;
    }
    throw err;
  }

  res.json(UpdateCandidateResponse.parse(serializeCandidate(candidate)));
});

router.delete("/candidates/:candidateId", async (req, res) => {
  const { candidateId } = DeleteCandidateParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  await db
    .update(candidatesTable)
    .set({ archivedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));
  res.status(204).end();
});

router.post("/candidates/:candidateId/restore", async (req, res) => {
  const { candidateId } = RestoreCandidateParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [candidate] = await db
    .update(candidatesTable)
    .set({ archivedAt: null })
    .where(eq(candidatesTable.id, candidateId))
    .returning();

  if (!candidate) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }

  res.json(RestoreCandidateResponse.parse(serializeCandidate(candidate)));
});

router.delete("/candidates/:candidateId/permanent", async (req, res) => {
  const { candidateId } = PermanentlyDeleteCandidateParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  await db.delete(candidatesTable).where(eq(candidatesTable.id, candidateId));
  res.status(204).end();
});

router.get("/candidates/:candidateId/resumes", async (req, res) => {
  const { candidateId } = ListResumesParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const resumes = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.candidateId, candidateId))
    .orderBy(sql`${resumesTable.version} DESC`);

  res.json(ListResumesResponse.parse(resumes.map(serializeResume)));
});

router.post("/candidates/:candidateId/resumes", async (req, res) => {
  const { candidateId } = CreateResumeParams.parse(req.params);
  const companyId = await companyIdForCandidate(candidateId);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  const body = CreateResumeBody.parse(req.body);

  let content = body.content ?? null;

  if (!content && body.fileUrl && body.fileUrl.startsWith("/objects/")) {
    try {
      const file = await objectStorageService.getObjectEntityFile(body.fileUrl);
      content = await extractResumeText(
        file,
        body.fileName,
        body.contentType ?? "",
      );
    } catch (err) {
      if (err instanceof ObjectNotFoundError) {
        res.status(400).json({ error: "Uploaded file not found in storage" });
        return;
      }
      req.log.error({ err }, "Resume text extraction failed");
    }
  }

  const [{ max }] = await db
    .select({ max: sql<number>`COALESCE(MAX(${resumesTable.version}), 0)` })
    .from(resumesTable)
    .where(eq(resumesTable.candidateId, candidateId));

  let parsed: ParsedResume | null = null;
  if (body.content && body.content.trim().length > 0) {
    try {
      parsed = await parseResumeContent(body.content);
    } catch (err) {
      req.log.warn({ err }, "Resume auto-parse failed; storing without parse");
      parsed = null;
    }
  }

  const [resume] = await db
    .insert(resumesTable)
    .values({
      candidateId,
      fileName: body.fileName,
      fileUrl: body.fileUrl,
      content,
      version: Number(max) + 1,
      ...(parsed
        ? {
            parsedSkills: parsed.skills,
            parsedYearsExperience: parsed.yearsExperience,
            parsedTitles: parsed.titles,
            parsedEducation: parsed.education,
            parsedAt: new Date(),
          }
        : {}),
    })
    .returning();

  res.status(201).json(CreateResumeResponse.parse(serializeResume(resume)));
});

router.post(
  "/candidates/:candidateId/resumes/:resumeId/parse",
  async (req, res) => {
    const { candidateId, resumeId } = ParseResumeParams.parse(req.params);
    const companyId = await companyIdForCandidate(candidateId);
    const member = await requireMember(req, res, companyId);
    if (!member) return;

    const [resume] = await db
      .select()
      .from(resumesTable)
      .where(
        and(
          eq(resumesTable.id, resumeId),
          eq(resumesTable.candidateId, candidateId),
        ),
      )
      .limit(1);
    if (!resume) {
      res.status(404).json({ error: "Resume not found" });
      return;
    }
    if (!resume.content || resume.content.trim().length === 0) {
      res.status(400).json({ error: "Resume has no content to parse" });
      return;
    }

    let parsed: ParsedResume;
    try {
      parsed = await parseResumeContent(resume.content);
    } catch (err) {
      req.log.error({ err }, "Resume parse failed");
      res
        .status(aiErrorStatus(err))
        .json({ error: aiUnavailableMessage("AI resume parsing", err) });
      return;
    }

    const [updated] = await db
      .update(resumesTable)
      .set({
        parsedSkills: parsed.skills,
        parsedYearsExperience: parsed.yearsExperience,
        parsedTitles: parsed.titles,
        parsedEducation: parsed.education,
        parsedAt: new Date(),
      })
      .where(eq(resumesTable.id, resumeId))
      .returning();

    res.json(ParseResumeResponse.parse(serializeResume(updated)));
  },
);

export default router;
