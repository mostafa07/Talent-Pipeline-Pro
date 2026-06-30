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

describe("jobs and candidates", () => {
  let user: TestUser;
  let companyId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Jobs Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("creates a job and auto-generates pipeline stages", async () => {
    const res = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({
        companyId,
        title: "Backend Engineer",
        department: "Engineering",
        employmentType: "full_time",
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Backend Engineer");
    const jobId = res.body.id;

    const stages = await request(app)
      .get(`/api/jobs/${jobId}/stages`)
      .set(...user.authHeader);
    expect(stages.status).toBe(200);
    expect(stages.body.length).toBeGreaterThan(0);
  });

  it("lists jobs for the company", async () => {
    const res = await request(app)
      .get("/api/jobs")
      .query({ companyId })
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("creates and lists candidates", async () => {
    const create = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({ companyId, firstName: "Jane", lastName: "Doe" });
    expect(create.status).toBe(201);
    expect(create.body.firstName).toBe("Jane");

    const list = await request(app)
      .get("/api/candidates")
      .query({ companyId })
      .set(...user.authHeader);
    expect(list.status).toBe(200);
    expect(
      list.body.some((c: { id: number }) => c.id === create.body.id),
    ).toBe(true);
  });

  it("rejects a stage whose position collides with an existing stage", async () => {
    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Stage Collision Role" });
    expect(jobRes.status).toBe(201);
    const jobId = jobRes.body.id;

    const first = await request(app)
      .post(`/api/jobs/${jobId}/stages`)
      .set(...user.authHeader)
      .send({ name: "Custom A", position: 99 });
    expect(first.status).toBe(201);

    const collision = await request(app)
      .post(`/api/jobs/${jobId}/stages`)
      .set(...user.authHeader)
      .send({ name: "Custom B", position: 99 });
    expect(collision.status).toBe(409);

    const otherStages = await request(app)
      .get(`/api/jobs/${jobId}/stages`)
      .set(...user.authHeader);
    const someStage = otherStages.body.find(
      (s: { position: number }) => s.position !== 99,
    );
    const moveOnto = await request(app)
      .patch(`/api/stages/${someStage.id}`)
      .set(...user.authHeader)
      .send({ position: 99 });
    expect(moveOnto.status).toBe(409);
  });

  it("blocks duplicate-email candidates and surfaces the existing match", async () => {
    const first = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Dup",
        lastName: "Original",
        email: "dup.guard@example.com",
      });
    expect(first.status).toBe(201);

    const dupe = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Dup",
        lastName: "Parsed",
        email: "DUP.GUARD@example.com",
      });
    expect(dupe.status).toBe(409);
    expect(dupe.body.existingCandidateId).toBe(first.body.id);
    expect(dupe.body.existingCandidateName).toBe("Dup Original");
    expect(typeof dupe.body.error).toBe("string");
  });

  it("rejects creating a job for a company the user is not a member of", async () => {
    const outsider = await createTestUser();
    const res = await request(app)
      .post("/api/jobs")
      .set(...outsider.authHeader)
      .send({ companyId, title: "Hacker Role" });
    expect(res.status).toBe(403);
    await deleteTestUser(outsider.id);
  });
});
