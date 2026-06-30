import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, companiesTable, candidatesTable, applicationsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  type TestUser,
} from "./helpers";

async function setPlan(companyId: number, plan: "free" | "pro"): Promise<void> {
  await db
    .update(companiesTable)
    .set({ plan })
    .where(eq(companiesTable.id, companyId));
}

describe("head-hunting PRO gate and graceful degradation", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Head Hunting Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Staff Engineer" });
    jobId = jobRes.body.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("blocks search on the free plan with an upgrade_required error", async () => {
    await setPlan(companyId, "free");
    const res = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/search`)
      .set(...user.authHeader)
      .send({ keywords: "golang" });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("upgrade_required");
  });

  it("blocks import on the free plan with an upgrade_required error", async () => {
    await setPlan(companyId, "free");
    const res = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/import`)
      .set(...user.authHeader)
      .send({ candidates: [] });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("upgrade_required");
  });

  it("rejects non-members before evaluating the plan", async () => {
    await setPlan(companyId, "pro");
    const outsider = await createTestUser();
    const res = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/search`)
      .set(...outsider.authHeader)
      .send({ keywords: "golang" });

    expect(res.status).toBe(403);
    expect(res.body.code).toBeUndefined();
    await deleteTestUser(outsider.id);
  });

  it("degrades to 503 when the sourcing provider is not configured (PRO)", async () => {
    await setPlan(companyId, "pro");
    const res = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/search`)
      .set(...user.authHeader)
      .send({ keywords: "golang" });

    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/not configured/i);
  });
});

describe("head-hunting import flow", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Head Hunting Import Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Principal Engineer" });
    jobId = jobRes.body.id;

    await setPlan(companyId, "pro");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  function sourcedCandidate(overrides: Record<string, unknown> = {}) {
    return {
      externalId: "ext-1",
      firstName: "Sourced",
      lastName: "Lead",
      title: "Backend Engineer",
      company: "Acme",
      location: "Remote",
      linkedinUrl: null,
      email: "sourced.lead@example.test",
      summary: "Strong backend background.",
      skills: ["go", "postgres"],
      matchScore: 88,
      matchSummary: "Great fit for the role.",
      ...overrides,
    };
  }

  it("imports sourced candidates into the pipeline and dedupes re-imports", async () => {
    const first = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/import`)
      .set(...user.authHeader)
      .send({ candidates: [sourcedCandidate()] });

    expect(first.status).toBe(200);
    expect(first.body.imported).toBe(1);
    expect(first.body.applicationIds).toHaveLength(1);

    const candidate = await db
      .select()
      .from(candidatesTable)
      .where(
        and(
          eq(candidatesTable.companyId, companyId),
          eq(candidatesTable.email, "sourced.lead@example.test"),
        ),
      );
    expect(candidate).toHaveLength(1);

    const apps = await db
      .select()
      .from(applicationsTable)
      .where(eq(applicationsTable.candidateId, candidate[0].id));
    expect(apps).toHaveLength(1);
    expect(apps[0].source).toBe("agency");
    expect(apps[0].aiScore).toBe(88);

    // Re-importing the same email must reuse the candidate and skip the dupe app.
    const second = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/import`)
      .set(...user.authHeader)
      .send({ candidates: [sourcedCandidate()] });

    expect(second.status).toBe(200);
    expect(second.body.imported).toBe(0);

    const candidateAfter = await db
      .select()
      .from(candidatesTable)
      .where(
        and(
          eq(candidatesTable.companyId, companyId),
          eq(candidatesTable.email, "sourced.lead@example.test"),
        ),
      );
    expect(candidateAfter).toHaveLength(1);
  });
});
