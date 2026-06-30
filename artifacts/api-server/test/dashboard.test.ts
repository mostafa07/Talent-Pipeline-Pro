import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  type TestUser,
} from "./helpers";

describe("dashboard", () => {
  let user: TestUser;
  let companyId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Dashboard Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("returns dashboard stats for a member", async () => {
    const res = await request(app)
      .get(`/api/companies/${companyId}/dashboard`)
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body).toBeTypeOf("object");
  });

  it("returns the activity feed for a member", async () => {
    const res = await request(app)
      .get(`/api/companies/${companyId}/activity`)
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("denies dashboard access to non-members", async () => {
    const outsider = await createTestUser();
    const res = await request(app)
      .get(`/api/companies/${companyId}/dashboard`)
      .set(...outsider.authHeader);

    expect(res.status).toBe(403);
    await deleteTestUser(outsider.id);
  });
});
