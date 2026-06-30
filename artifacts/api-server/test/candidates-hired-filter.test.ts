import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, stagesTable, applicationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  createCandidateDirect,
  type TestUser,
} from "./helpers";

describe("hired candidates filter and dashboard consistency", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;
  let stageId: number;
  let hiredTwiceId: number;
  let hiredOnceId: number;
  let notHiredId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Hired Filter Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Backend Engineer" });
    jobId = jobRes.body.id;

    const [stage] = await db
      .select()
      .from(stagesTable)
      .where(eq(stagesTable.jobId, jobId))
      .limit(1);
    stageId = stage.id;

    const hiredTwice = await createCandidateDirect(companyId, "Hank", "Twice");
    hiredTwiceId = hiredTwice.id;
    const hiredOnce = await createCandidateDirect(companyId, "Olive", "Once");
    hiredOnceId = hiredOnce.id;
    const notHired = await createCandidateDirect(companyId, "Nadia", "Active");
    notHiredId = notHired.id;

    // One candidate hired into two roles (two hired applications).
    await db.insert(applicationsTable).values([
      { jobId, candidateId: hiredTwiceId, stageId, status: "hired" },
      { jobId, candidateId: hiredTwiceId, stageId, status: "hired" },
      { jobId, candidateId: hiredOnceId, stageId, status: "hired" },
      { jobId, candidateId: notHiredId, stageId, status: "active" },
    ]);
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("returns only candidates with at least one hired application", async () => {
    const res = await request(app)
      .get(`/api/candidates?companyId=${companyId}&status=hired`)
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    const ids = res.body.map((c: { id: number }) => c.id).sort();
    expect(ids).toEqual([hiredTwiceId, hiredOnceId].sort());
    expect(ids).not.toContain(notHiredId);
  });

  it("keeps the dashboard Hires count consistent with the filtered list", async () => {
    const dashRes = await request(app)
      .get(`/api/companies/${companyId}/dashboard`)
      .set(...user.authHeader);
    expect(dashRes.status).toBe(200);

    const listRes = await request(app)
      .get(`/api/candidates?companyId=${companyId}&status=hired`)
      .set(...user.authHeader);
    expect(listRes.status).toBe(200);

    // Two distinct candidates are hired even though one has two hired
    // applications; the count must match the filtered list length.
    expect(dashRes.body.hires).toBe(2);
    expect(dashRes.body.hires).toBe(listRes.body.length);
  });

  it("returns the full list when no status filter is applied", async () => {
    const res = await request(app)
      .get(`/api/candidates?companyId=${companyId}`)
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    const ids = res.body.map((c: { id: number }) => c.id);
    expect(ids).toContain(notHiredId);
    expect(ids).toContain(hiredOnceId);
    expect(ids).toContain(hiredTwiceId);
  });
});
