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
import { db, emailsTable, applicationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));
vi.mock("../src/lib/email", () => ({
  sendCandidateEmail: sendMock,
}));

import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  type TestUser,
} from "./helpers";

describe("candidate emails: send and history", () => {
  let user: TestUser;
  let companyId: number;
  let applicationId: number;
  let noEmailApplicationId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Email Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");

    const jobRes = await request(app)
      .post("/api/jobs")
      .set(...user.authHeader)
      .send({ companyId, title: "Support Engineer" });
    const jobId: number = jobRes.body.id;

    const candidateRes = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({
        companyId,
        firstName: "Mailable",
        lastName: "Candidate",
        email: "mailable@example.test",
      });
    const candidateId: number = candidateRes.body.id;

    const appRes = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId, source: "referral" });
    applicationId = appRes.body.id;

    const noEmailCandidate = await request(app)
      .post("/api/candidates")
      .set(...user.authHeader)
      .send({ companyId, firstName: "Anon", lastName: "NoEmail" });
    const appNoEmail = await request(app)
      .post("/api/applications")
      .set(...user.authHeader)
      .send({ jobId, candidateId: noEmailCandidate.body.id, source: "referral" });
    noEmailApplicationId = appNoEmail.body.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  beforeEach(() => {
    sendMock.mockReset();
  });

  it("records a sent email and surfaces it in history when delivery succeeds", async () => {
    sendMock.mockResolvedValue({ ok: true });

    const res = await request(app)
      .post(`/api/applications/${applicationId}/emails`)
      .set(...user.authHeader)
      .send({ subject: "Welcome", body: "Thanks for applying." });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("sent");
    expect(res.body.toEmail).toBe("mailable@example.test");
    expect(res.body.error).toBeNull();
    expect(sendMock).toHaveBeenCalledTimes(1);

    const history = await request(app)
      .get(`/api/applications/${applicationId}/emails`)
      .set(...user.authHeader);
    expect(history.status).toBe(200);
    expect(history.body.some((e: { id: number }) => e.id === res.body.id)).toBe(
      true,
    );
  });

  it("records a failed email with the error reason when delivery fails", async () => {
    sendMock.mockResolvedValue({
      ok: false,
      error: "Email delivery is not configured.",
    });

    const res = await request(app)
      .post(`/api/applications/${applicationId}/emails`)
      .set(...user.authHeader)
      .send({ subject: "Update", body: "Status update." });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("failed");
    expect(res.body.error).toMatch(/not configured/i);

    const row = await db
      .select()
      .from(emailsTable)
      .where(eq(emailsTable.id, res.body.id))
      .limit(1);
    expect(row[0]?.status).toBe("failed");
  });

  it("rejects sending to a candidate without an email address", async () => {
    sendMock.mockResolvedValue({ ok: true });

    const res = await request(app)
      .post(`/api/applications/${noEmailApplicationId}/emails`)
      .set(...user.authHeader)
      .send({ subject: "Hi", body: "No address on file." });

    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("forbids a non-member from reading or sending email for an application", async () => {
    const outsider = await createTestUser();

    const list = await request(app)
      .get(`/api/applications/${applicationId}/emails`)
      .set(...outsider.authHeader);
    expect(list.status).toBe(403);

    sendMock.mockResolvedValue({ ok: true });
    const send = await request(app)
      .post(`/api/applications/${applicationId}/emails`)
      .set(...outsider.authHeader)
      .send({ subject: "Sneaky", body: "Should be blocked." });
    expect(send.status).toBe(403);
    expect(sendMock).not.toHaveBeenCalled();

    await deleteTestUser(outsider.id);
  });

  it("does not leak email history across applications/tenants", async () => {
    const apps = await db
      .select()
      .from(applicationsTable)
      .where(eq(applicationsTable.id, noEmailApplicationId));
    expect(apps).toHaveLength(1);

    const history = await request(app)
      .get(`/api/applications/${noEmailApplicationId}/emails`)
      .set(...user.authHeader);
    expect(history.status).toBe(200);
    expect(Array.isArray(history.body)).toBe(true);
    expect(
      history.body.every(
        (e: { applicationId: number }) =>
          e.applicationId === noEmailApplicationId,
      ),
    ).toBe(true);
  });
});
