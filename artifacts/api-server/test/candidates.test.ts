import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  db,
  resumesTable,
  applicationsTable,
  notesTable,
  interviewsTable,
  feedbackTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  type TestUser,
} from "./helpers";

describe("candidate duplicate guard", () => {
  let user: TestUser;
  let companyId: number;
  let otherCompanyId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Dup Guard Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const other = await createCompanyDirect("Dup Guard Other Co");
    otherCompanyId = other.id;
    await addMemberDirect(otherCompanyId, user.id, "admin");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteCompany(otherCompanyId);
    await deleteTestUser(user.id);
  });

  it("rejects a duplicate email in the same company with 409", async () => {
    const first = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.test",
      });
    expect(first.status).toBe(201);

    const dup = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Ada",
        lastName: "Duplicate",
        email: "ada@example.test",
      });
    expect(dup.status).toBe(409);
    expect(dup.body.error).toContain("ada@example.test");
  });

  it("treats the duplicate check as case-insensitive", async () => {
    const dup = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Ada",
        lastName: "Caps",
        email: "ADA@example.test",
      });
    expect(dup.status).toBe(409);
  });

  it("allows the same email in a different company", async () => {
    const res = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId: otherCompanyId,
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.test",
      });
    expect(res.status).toBe(201);
    expect(res.body.companyId).toBe(otherCompanyId);
  });
});

describe("candidate deletion cascade and authorization", () => {
  let user: TestUser;
  let companyId: number;
  let otherCompanyId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Delete Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const other = await createCompanyDirect("Delete Foreign Co");
    otherCompanyId = other.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteCompany(otherCompanyId);
    await deleteTestUser(user.id);
  });

  it("archives (soft-deletes) a candidate, preserving applications and children", async () => {
    const candidateRes = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Grace",
        lastName: "Hopper",
        email: "grace@example.test",
      });
    expect(candidateRes.status).toBe(201);
    const candidateId: number = candidateRes.body.id;

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Compiler Engineer" });
    expect(jobRes.status).toBe(201);
    const jobId: number = jobRes.body.id;

    const resumeRes = await request(app)
      .post(`/api/candidates/${candidateId}/resumes`)
      .set(...user.authHeader)
      .send({ fileName: "grace.pdf", content: "experienced" });
    expect(resumeRes.status).toBe(201);

    const appRes = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId, source: "referral" });
    expect(appRes.status).toBe(201);

    // Soft delete = archive.
    const del = await request(app)
      .delete(`/api/candidates/${candidateId}`)
      .set(...user.authHeader);
    expect(del.status).toBe(204);

    // Candidate is still retrievable and now marked archived.
    const getArchived = await request(app)
      .get(`/api/candidates/${candidateId}`)
      .set(...user.authHeader);
    expect(getArchived.status).toBe(200);
    expect(getArchived.body.archivedAt).toBeTruthy();

    // Applications and resumes are preserved by an archive.
    const apps = await db
      .select()
      .from(applicationsTable)
      .where(eq(applicationsTable.candidateId, candidateId));
    expect(apps).toHaveLength(1);

    const resumes = await db
      .select()
      .from(resumesTable)
      .where(eq(resumesTable.candidateId, candidateId));
    expect(resumes).toHaveLength(1);

    // Restore clears the archived flag.
    const restore = await request(app)
      .post(`/api/candidates/${candidateId}/restore`)
      .set(...user.authHeader);
    expect(restore.status).toBe(200);
    expect(restore.body.archivedAt).toBeNull();
  });

  it("permanently deletes a candidate, cascading to applications, resumes, notes, interviews, and feedback", async () => {
    const candidateRes = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Ada",
        lastName: "Byron",
        email: "ada.byron@example.test",
      });
    expect(candidateRes.status).toBe(201);
    const candidateId: number = candidateRes.body.id;

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Mathematician" });
    expect(jobRes.status).toBe(201);
    const jobId: number = jobRes.body.id;

    const resumeRes = await request(app)
      .post(`/api/candidates/${candidateId}/resumes`)
      .set(...user.authHeader)
      .send({ fileName: "ada.pdf", content: "experienced" });
    expect(resumeRes.status).toBe(201);

    const appRes = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId, source: "referral" });
    expect(appRes.status).toBe(201);
    const applicationId: number = appRes.body.id;

    const noteRes = await request(app)
      .post(`/api/applications/${applicationId}/notes`)
      .set(...user.authHeader)
      .send({ body: "Great candidate." });
    expect(noteRes.status).toBe(201);

    const interviewRes = await request(app)
      .post(`/api/applications/${applicationId}/interviews`)
      .set(...user.authHeader)
      .send({
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        type: "video",
        interviewerName: "Reviewer",
      });
    expect(interviewRes.status).toBe(201);

    const feedbackRes = await request(app)
      .post(`/api/applications/${applicationId}/feedback`)
      .set(...user.authHeader)
      .send({ recommendation: "hire", rating: 5, comment: "Strong." });
    expect(feedbackRes.status).toBe(201);

    const del = await request(app)
      .delete(`/api/candidates/${candidateId}/permanent`)
      .set(...user.authHeader);
    expect(del.status).toBe(204);

    const apps = await db
      .select()
      .from(applicationsTable)
      .where(eq(applicationsTable.candidateId, candidateId));
    expect(apps).toHaveLength(0);

    const resumes = await db
      .select()
      .from(resumesTable)
      .where(eq(resumesTable.candidateId, candidateId));
    expect(resumes).toHaveLength(0);

    const notes = await db
      .select()
      .from(notesTable)
      .where(eq(notesTable.applicationId, applicationId));
    expect(notes).toHaveLength(0);

    const interviews = await db
      .select()
      .from(interviewsTable)
      .where(eq(interviewsTable.applicationId, applicationId));
    expect(interviews).toHaveLength(0);

    const feedback = await db
      .select()
      .from(feedbackTable)
      .where(eq(feedbackTable.applicationId, applicationId));
    expect(feedback).toHaveLength(0);

    const getDeleted = await request(app)
      .get(`/api/candidates/${candidateId}`)
      .set(...user.authHeader);
    expect(getDeleted.status).toBe(404);
  });

  it("forbids a non-member from deleting another company's candidate", async () => {
    const candidateRes = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Katherine",
        lastName: "Johnson",
        email: "katherine@example.test",
      });
    expect(candidateRes.status).toBe(201);
    const candidateId: number = candidateRes.body.id;

    const outsider = await createTestUser();
    const del = await request(app)
      .delete(`/api/candidates/${candidateId}`)
      .set(...outsider.authHeader);
    expect(del.status).toBe(403);

    const stillThere = await db
      .select()
      .from(applicationsTable)
      .where(eq(applicationsTable.candidateId, candidateId));
    expect(stillThere).toBeDefined();

    const get = await request(app)
      .get(`/api/candidates/${candidateId}`)
      .set(...user.authHeader);
    expect(get.status).toBe(200);

    await deleteTestUser(outsider.id);
  });
});

describe("candidate list aggregate screening flag", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Screening Flag Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Data Scientist" });
    jobId = jobRes.body.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  async function createCandidateWithFlags(
    name: string,
    flags: Array<"recommended" | "review" | "unlikely">,
  ): Promise<number> {
    const candidateRes = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({ companyId, firstName: name, lastName: "Tester" });
    const candidateId: number = candidateRes.body.id;

    for (const flag of flags) {
      const appRes = await request(app)
        .post("/api/applications")
        .set(...user.authHeader)
        .send({ jobId, candidateId, source: "referral" });
      await db
        .update(applicationsTable)
        .set({ screeningFlag: flag })
        .where(eq(applicationsTable.id, appRes.body.id));
    }
    return candidateId;
  }

  it("returns the best flag across a candidate's applications", async () => {
    // unlikely + review + recommended => recommended wins
    const bestId = await createCandidateWithFlags("Aggregate", [
      "unlikely",
      "review",
      "recommended",
    ]);
    // unlikely + review => review wins
    const reviewId = await createCandidateWithFlags("Review", [
      "unlikely",
      "review",
    ]);
    // only unlikely
    const unlikelyId = await createCandidateWithFlags("Unlikely", ["unlikely"]);
    // no screened applications => null flag
    const noFlagId = await createCandidateWithFlags("NoFlag", []);

    const list = await request(app)
      .get("/api/candidates")
      .query({ companyId })
      .set(...user.authHeader);
    expect(list.status).toBe(200);

    const byId = new Map<number, string | null>(
      list.body.map((c: { id: number; screeningFlag: string | null }) => [
        c.id,
        c.screeningFlag,
      ]),
    );
    expect(byId.get(bestId)).toBe("recommended");
    expect(byId.get(reviewId)).toBe("review");
    expect(byId.get(unlikelyId)).toBe("unlikely");
    expect(byId.get(noFlagId)).toBeNull();
  });

  it("does not leak screening flags across companies", async () => {
    const otherUser = await createTestUser();
    const otherCompany = await createCompanyDirect("Other Screening Co");
    await addMemberDirect(otherCompany.id, otherUser.id, "admin");

    const list = await request(app)
      .get("/api/candidates")
      .query({ companyId: otherCompany.id })
      .set(...otherUser.authHeader);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(0);

    await deleteCompany(otherCompany.id);
    await deleteTestUser(otherUser.id);
  });
});
