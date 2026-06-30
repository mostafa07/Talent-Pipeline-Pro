import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  createJobDirect,
  createCandidateDirect,
  type TestUser,
} from "./helpers";

describe("applications and tenant isolation", () => {
  let user: TestUser;
  let companyId: number;
  let otherCompanyId: number;
  let jobId: number;
  let candidateId: number;
  let foreignCandidateId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Apps Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const other = await createCompanyDirect("Foreign Co");
    otherCompanyId = other.id;

    // Create a job (via API so default stages exist).
    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "QA Engineer" });
    jobId = jobRes.body.id;

    const cand = await createCandidateDirect(companyId, "Pat", "Tester");
    candidateId = cand.id;

    const foreign = await createCandidateDirect(
      otherCompanyId,
      "Foreign",
      "Person",
    );
    foreignCandidateId = foreign.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteCompany(otherCompanyId);
    await deleteTestUser(user.id);
  });

  it("creates an application linking a candidate to a job", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId, source: "linkedin" });

    expect(res.status).toBe(201);
    expect(res.body.candidateId).toBe(candidateId);
    expect(res.body.jobId).toBe(jobId);
  });

  it("rejects linking a candidate from another company (tenant isolation)", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId: foreignCandidateId });

    expect(res.status).toBe(400);
  });

  it("lists applications for a job", async () => {
    const res = await request(app)
      .get(`/api/jobs/${jobId}/applications`)
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("schedules an interview with a valid type", async () => {
    const apps = await request(app)
      .get(`/api/jobs/${jobId}/applications`)
      .set(...user.authHeader);
    const applicationId = apps.body[0].id;

    const res = await request(app)
      .post(`/api/applications/${applicationId}/interviews`)
      .set(...user.authHeader)
      .send({
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        type: "video",
        interviewerName: "Sam Reviewer",
      });

    expect(res.status).toBe(201);
    expect(res.body.type).toBe("video");

    const list = await request(app)
      .get(`/api/applications/${applicationId}/interviews`)
      .set(...user.authHeader);
    expect(list.status).toBe(200);
    expect(list.body.length).toBeGreaterThanOrEqual(1);
  });

  it("submits feedback for an application", async () => {
    const apps = await request(app)
      .get(`/api/jobs/${jobId}/applications`)
      .set(...user.authHeader);
    const applicationId = apps.body[0].id;

    const res = await request(app)
      .post(`/api/applications/${applicationId}/feedback`)
      .set(...user.authHeader)
      .send({ recommendation: "hire", rating: 5, comment: "Strong hire." });

    expect(res.status).toBe(201);
    expect(res.body.recommendation).toBe("hire");
  });
});
