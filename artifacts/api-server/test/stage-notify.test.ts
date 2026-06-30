import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { eq } from "drizzle-orm";
import app from "../src/app";
import { db, candidatesTable } from "@workspace/db";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  createCandidateDirect,
  type TestUser,
} from "./helpers";

describe("per-stage notify-on-move control", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;
  let candidateId: number;
  let stages: Array<{ id: number; name: string; notifyOnMove: boolean }>;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Notify Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Backend Engineer" });
    jobId = jobRes.body.id;

    const cand = await createCandidateDirect(companyId, "Casey", "Mover");
    candidateId = cand.id;
    // Candidate must have an email for any status-change email to be attempted.
    await db
      .update(candidatesTable)
      .set({ email: `casey.mover.${Date.now()}@example.com` })
      .where(eq(candidatesTable.id, candidateId));

    const stagesRes = await request(app)
      .get(`/api/jobs/${jobId}/stages`)
      .set(...user.authHeader);
    stages = stagesRes.body;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("defaults new stages to notify on move", () => {
    expect(stages.length).toBeGreaterThan(0);
    for (const s of stages) {
      expect(s.notifyOnMove).toBe(true);
    }
  });

  it("records a status-change email when destination stage notifies", async () => {
    const appRes = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId, stageId: stages[0].id });
    const applicationId = appRes.body.id;

    // Move into a stage that notifies (the default for every stage).
    const target = stages[1];
    await request(app)
      .patch(`/api/applications/${applicationId}`)
      .set(...user.authHeader)
      .send({ stageId: target.id });

    const emailsRes = await request(app)
      .get(`/api/applications/${applicationId}/emails`)
      .set(...user.authHeader);
    const statusEmails = emailsRes.body.filter(
      (e: { type: string }) => e.type === "status_change",
    );
    expect(statusEmails.length).toBe(1);
  });

  it("does not email when the destination stage opts out", async () => {
    // Turn off notifications for a stage.
    const quiet = stages[2];
    const patchRes = await request(app)
      .patch(`/api/stages/${quiet.id}`)
      .set(...user.authHeader)
      .send({ notifyOnMove: false });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.notifyOnMove).toBe(false);

    const cand = await createCandidateDirect(companyId, "Quiet", "Candidate");
    await db
      .update(candidatesTable)
      .set({ email: `quiet.candidate.${Date.now()}@example.com` })
      .where(eq(candidatesTable.id, cand.id));

    const appRes = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId: cand.id, stageId: stages[0].id });
    const applicationId = appRes.body.id;

    await request(app)
      .patch(`/api/applications/${applicationId}`)
      .set(...user.authHeader)
      .send({ stageId: quiet.id });

    const emailsRes = await request(app)
      .get(`/api/applications/${applicationId}/emails`)
      .set(...user.authHeader);
    const statusEmails = emailsRes.body.filter(
      (e: { type: string }) => e.type === "status_change",
    );
    expect(statusEmails.length).toBe(0);
  });
});
