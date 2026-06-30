import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, companiesTable } from "@workspace/db";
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

describe("billing", () => {
  let admin: TestUser;
  let recruiter: TestUser;
  let companyId: number;

  beforeAll(async () => {
    admin = await createTestUser();
    recruiter = await createTestUser();
    const company = await createCompanyDirect("Billing Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, admin.id, "admin");
    await addMemberDirect(companyId, recruiter.id, "recruiter");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(admin.id);
    await deleteTestUser(recruiter.id);
  });

  it("returns billing status for a member (free plan, Stripe not configured)", async () => {
    const res = await request(app)
      .get(`/api/companies/${companyId}/billing`)
      .set(...admin.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.plan).toBe("free");
    expect(res.body.stripeConfigured).toBe(false);
  });

  it("reflects a stored PRO plan when Stripe is not configured", async () => {
    await db
      .update(companiesTable)
      .set({ plan: "pro" })
      .where(eq(companiesTable.id, companyId));

    const res = await request(app)
      .get(`/api/companies/${companyId}/billing`)
      .set(...admin.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.plan).toBe("pro");

    await db
      .update(companiesTable)
      .set({ plan: "free" })
      .where(eq(companiesTable.id, companyId));
  });

  it("denies billing visibility to non-members", async () => {
    const outsider = await createTestUser();
    const res = await request(app)
      .get(`/api/companies/${companyId}/billing`)
      .set(...outsider.authHeader);

    expect(res.status).toBe(403);
    await deleteTestUser(outsider.id);
  });

  it("returns 503 for checkout when Stripe is not configured (admin)", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/billing/checkout`)
      .set(...admin.authHeader)
      .send({});

    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/not configured/i);
  });

  it("forbids a non-admin from starting checkout before the Stripe check", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/billing/checkout`)
      .set(...recruiter.authHeader)
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/admin/i);
  });

  it("returns 503 for the billing portal when Stripe is not configured (admin)", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/billing/portal`)
      .set(...admin.authHeader)
      .send({});

    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/not configured/i);
  });

  it("forbids a non-admin from opening the billing portal", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/billing/portal`)
      .set(...recruiter.authHeader)
      .send({});

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/admin/i);
  });

  it("rejects billing endpoints without authentication", async () => {
    const res = await request(app).get(`/api/companies/${companyId}/billing`);
    expect(res.status).toBe(401);
  });
});
