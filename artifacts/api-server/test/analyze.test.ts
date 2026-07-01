import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  vi,
} from "vitest";
import request from "supertest";

const { createMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
}));

vi.mock("@workspace/integrations-openai-ai-server", () => ({
  openai: { chat: { completions: { create: createMock } } },
}));

import app from "../src/app";
import { db, candidatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  createCandidateDirect,
  type TestUser,
} from "./helpers";

function analysis(score: number, summary: string) {
  return {
    choices: [
      {
        message: {
          content: JSON.stringify({
            score,
            summary,
            skillsMatch: score,
            experienceMatch: score,
            strengths: ["Relevant experience"],
            gaps: ["Missing a niche skill"],
            recommendation: score >= 70 ? "hire" : "maybe",
            screeningFlag: score >= 70 ? "recommended" : "review",
          }),
        },
      },
    ],
  };
}

describe("consistent AI candidate analysis", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;
  let candidateId: number;
  let applicationId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Analyze Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Backend Engineer", requirements: "Go, Postgres" });
    jobId = jobRes.body.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  // Fresh candidate + application per test so stored analysis state never leaks
  // between cases.
  beforeEach(async () => {
    createMock.mockReset();
    const cand = await createCandidateDirect(companyId, "Casey", "Coder");
    candidateId = cand.id;
    const appRes = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId });
    applicationId = appRes.body.id;
  });

  it("reuses the stored analysis unchanged when inputs are unchanged", async () => {
    createMock.mockResolvedValue(analysis(82, "Strong overall fit."));

    const first = await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({});
    expect(first.status).toBe(200);
    expect(first.body.aiScore).toBe(82);
    expect(createMock).toHaveBeenCalledTimes(1);

    // A second run with a *different* mocked result must not call the model and
    // must return the byte-for-byte identical stored analysis.
    createMock.mockResolvedValue(analysis(11, "Totally different result."));

    const second = await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({});
    expect(second.status).toBe(200);
    // Still only the single call from the first run — the reuse path did not
    // call the model again.
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(second.body.aiScore).toBe(82);
    expect(second.body.aiSummary).toBe(first.body.aiSummary);
    expect(second.body.aiBreakdown).toEqual(first.body.aiBreakdown);
    expect(second.body.screeningFlag).toBe(first.body.screeningFlag);
  });

  it("pins deterministic generation settings on recompute", async () => {
    createMock.mockResolvedValue(analysis(82, "Strong overall fit."));

    await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({ force: true });

    expect(createMock).toHaveBeenCalledTimes(1);
    const [params] = createMock.mock.calls[0];
    expect(params.seed).toBeTypeOf("number");
    expect(params.temperature).toBe(0);
  });

  it("recomputes when a candidate input changes", async () => {
    createMock.mockResolvedValue(analysis(82, "Strong overall fit."));

    // Prime a stored analysis for the current inputs.
    await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({});
    expect(createMock).toHaveBeenCalledTimes(1);

    // Change an input that feeds the fingerprint.
    await db
      .update(candidatesTable)
      .set({ currentTitle: "Principal Engineer" })
      .where(eq(candidatesTable.id, candidateId));

    createMock.mockResolvedValue(analysis(64, "Different after profile change."));

    const res = await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({});
    expect(res.status).toBe(200);
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(res.body.aiScore).toBe(64);
  });

  it("recomputes when force is requested even if inputs are unchanged", async () => {
    createMock.mockResolvedValue(analysis(64, "Different after profile change."));

    // Establish a stored analysis for the current inputs.
    await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({});
    expect(createMock).toHaveBeenCalledTimes(1);

    createMock.mockResolvedValue(analysis(90, "Forced fresh run."));

    const res = await request(app)
      .post(`/api/applications/${applicationId}/analyze`)
      .set(...user.authHeader)
      .send({ force: true });
    expect(res.status).toBe(200);
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(res.body.aiScore).toBe(90);
  });
});
