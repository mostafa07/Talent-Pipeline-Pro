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

describe("role-based permissions on company management", () => {
  let admin: TestUser;
  let recruiter: TestUser;
  let interviewer: TestUser;
  let companyId: number;

  beforeAll(async () => {
    admin = await createTestUser();
    recruiter = await createTestUser();
    interviewer = await createTestUser();
    const company = await createCompanyDirect("Roles Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, admin.id, "admin");
    await addMemberDirect(companyId, recruiter.id, "recruiter");
    await addMemberDirect(companyId, interviewer.id, "interviewer");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(admin.id);
    await deleteTestUser(recruiter.id);
    await deleteTestUser(interviewer.id);
  });

  it("lets any member read the member roster", async () => {
    for (const member of [admin, recruiter, interviewer]) {
      const res = await request(app)
        .get(`/api/companies/${companyId}/members`)
        .set(...member.authHeader);
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("forbids a recruiter from editing company details", async () => {
    const res = await request(app)
      .patch(`/api/companies/${companyId}`)
      .set(...recruiter.authHeader)
      .send({ industry: "Should Not Apply" });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/admin/i);
  });

  it("forbids an interviewer from editing company details", async () => {
    const res = await request(app)
      .patch(`/api/companies/${companyId}`)
      .set(...interviewer.authHeader)
      .send({ industry: "Should Not Apply" });
    expect(res.status).toBe(403);
  });

  it("forbids a recruiter from adding members", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/members`)
      .set(...recruiter.authHeader)
      .send({ email: "new.person@example.test", role: "recruiter" });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/admin/i);
  });

  it("forbids an interviewer from removing members", async () => {
    const roster = await request(app)
      .get(`/api/companies/${companyId}/members`)
      .set(...admin.authHeader);
    const recruiterMember = roster.body.find(
      (m: { userId: string; id: number }) => m.userId === recruiter.id,
    );
    expect(recruiterMember).toBeTruthy();

    const res = await request(app)
      .delete(`/api/companies/${companyId}/members/${recruiterMember.id}`)
      .set(...interviewer.authHeader);
    expect(res.status).toBe(403);
  });

  it("allows an admin to edit company details", async () => {
    const res = await request(app)
      .patch(`/api/companies/${companyId}`)
      .set(...admin.authHeader)
      .send({ industry: "Robotics" });
    expect(res.status).toBe(200);
    expect(res.body.industry).toBe("Robotics");
  });
});
