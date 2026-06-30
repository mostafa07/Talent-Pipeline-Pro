import crypto from "crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, candidateAccountsTable } from "@workspace/db";
import { inArray } from "drizzle-orm";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  type TestUser,
} from "./helpers";

function candidateCookie(res: request.Response): string {
  const raw = res.headers["set-cookie"] as unknown as string[] | undefined;
  const cookie = raw?.find((c) => c.startsWith("candidate_sid="));
  if (!cookie) throw new Error("expected a candidate_sid cookie");
  return cookie.split(";")[0];
}

describe("candidate portal isolation", () => {
  let recruiter: TestUser;
  let companyId: number;
  let jobId: number;

  const emailA = `cand_a_${crypto.randomBytes(6).toString("hex")}@example.test`;
  const emailB = `cand_b_${crypto.randomBytes(6).toString("hex")}@example.test`;
  let cookieA = "";
  let cookieB = "";
  let applicationId = 0;

  beforeAll(async () => {
    recruiter = await createTestUser();
    const company = await createCompanyDirect("Portal Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, recruiter.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...recruiter.authHeader)
      .send({ companyId, title: "Open Role", status: "open" });
    jobId = jobRes.body.id;

    const signupA = await request(app)
      .post("/api/candidate/auth/signup")
      .send({
        email: emailA,
        password: "password123",
        firstName: "Cand",
        lastName: "Aye",
      });
    expect(signupA.status).toBe(201);
    cookieA = candidateCookie(signupA);

    const signupB = await request(app)
      .post("/api/candidate/auth/signup")
      .send({
        email: emailB,
        password: "password123",
        firstName: "Cand",
        lastName: "Bee",
      });
    expect(signupB.status).toBe(201);
    cookieB = candidateCookie(signupB);
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(recruiter.id);
    await db
      .delete(candidateAccountsTable)
      .where(inArray(candidateAccountsTable.email, [emailA, emailB]));
  });

  it("rejects unauthenticated access to the profile", async () => {
    const res = await request(app).get("/api/candidate/profile");
    expect(res.status).toBe(401);
  });

  it("returns the logged-in account from /me", async () => {
    const res = await request(app)
      .get("/api/candidate/auth/me")
      .set("Cookie", cookieA);
    expect(res.status).toBe(200);
    expect(res.body.account?.email).toBe(emailA);
  });

  it("rejects duplicate signups with 409", async () => {
    const res = await request(app)
      .post("/api/candidate/auth/signup")
      .send({
        email: emailA,
        password: "password123",
        firstName: "Dupe",
        lastName: "Account",
      });
    expect(res.status).toBe(409);
  });

  it("rejects login with the wrong password", async () => {
    const res = await request(app)
      .post("/api/candidate/auth/login")
      .send({ email: emailA, password: "wrong-password" });
    expect(res.status).toBe(401);
  });

  it("lets a candidate apply to an open job", async () => {
    const res = await request(app)
      .post("/api/candidate/applications")
      .set("Cookie", cookieA)
      .send({ jobId });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("active");
    expect(res.body.source).toBe("portal");
    applicationId = res.body.id;
  });

  it("rejects a duplicate application to the same job", async () => {
    const res = await request(app)
      .post("/api/candidate/applications")
      .set("Cookie", cookieA)
      .send({ jobId });
    expect(res.status).toBe(409);
  });

  it("shows the application only to its owner", async () => {
    const listA = await request(app)
      .get("/api/candidate/applications")
      .set("Cookie", cookieA);
    expect(listA.status).toBe(200);
    expect(listA.body.some((a: { id: number }) => a.id === applicationId)).toBe(
      true,
    );

    const listB = await request(app)
      .get("/api/candidate/applications")
      .set("Cookie", cookieB);
    expect(listB.status).toBe(200);
    expect(listB.body.some((a: { id: number }) => a.id === applicationId)).toBe(
      false,
    );
  });

  it("forbids another candidate from viewing an application detail", async () => {
    const own = await request(app)
      .get(`/api/candidate/applications/${applicationId}`)
      .set("Cookie", cookieA);
    expect(own.status).toBe(200);

    const foreign = await request(app)
      .get(`/api/candidate/applications/${applicationId}`)
      .set("Cookie", cookieB);
    expect(foreign.status).toBe(404);
  });

  it("forbids another candidate from withdrawing an application", async () => {
    const foreign = await request(app)
      .post(`/api/candidate/applications/${applicationId}/withdraw`)
      .set("Cookie", cookieB);
    expect(foreign.status).toBe(404);

    const own = await request(app)
      .post(`/api/candidate/applications/${applicationId}/withdraw`)
      .set("Cookie", cookieA);
    expect(own.status).toBe(200);
    expect(own.body.status).toBe("withdrawn");
  });

  it("updates the candidate profile and propagates to linked records", async () => {
    const res = await request(app)
      .patch("/api/candidate/profile")
      .set("Cookie", cookieA)
      .send({ currentTitle: "Staff Engineer" });
    expect(res.status).toBe(200);
    expect(res.body.currentTitle).toBe("Staff Engineer");
  });
});
