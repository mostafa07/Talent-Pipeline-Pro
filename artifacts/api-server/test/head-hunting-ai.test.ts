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
import { db, companiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const { createMock, searchMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
  searchMock: vi.fn(),
}));

vi.mock("@workspace/integrations-openai-ai-server", () => ({
  openai: { chat: { completions: { create: createMock } } },
}));

vi.mock("../src/lib/sourcing", () => ({
  SourcingNotConfiguredError: class SourcingNotConfiguredError extends Error {},
  getSourcingProvider: () => ({
    name: "mock-provider",
    isConfigured: () => true,
    search: searchMock,
  }),
}));

import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  createJobDirect,
  type TestUser,
} from "./helpers";

const PROFILES = [
  {
    externalId: "p-alice",
    firstName: "Alice",
    lastName: "Anders",
    title: "Junior Engineer",
    company: "Startup",
    location: "NYC",
    linkedinUrl: null,
    email: "alice@example.test",
    summary: "Early career.",
    skills: ["js"],
  },
  {
    externalId: "p-bob",
    firstName: "Bob",
    lastName: "Brown",
    title: "Senior Engineer",
    company: "BigCo",
    location: "SF",
    linkedinUrl: null,
    email: "bob@example.test",
    summary: "Deep backend experience.",
    skills: ["go", "postgres"],
  },
];

describe("head-hunting AI ranking (mocked sourcing + OpenAI)", () => {
  let user: TestUser;
  let companyId: number;
  let jobId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Head Hunting AI Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");
    const job = await createJobDirect(companyId, "Backend Role");
    jobId = job.id;
    await db
      .update(companiesTable)
      .set({ plan: "pro" })
      .where(eq(companiesTable.id, companyId));
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  beforeEach(() => {
    createMock.mockReset();
    searchMock.mockReset();
    searchMock.mockResolvedValue(PROFILES);
  });

  it("ranks and sorts sourced profiles by AI score", async () => {
    createMock.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify([
              { index: 0, score: 30, summary: "Underqualified." },
              { index: 1, score: 95, summary: "Excellent match." },
            ]),
          },
        },
      ],
    });

    const res = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/search`)
      .set(...user.authHeader)
      .send({ keywords: "backend" });

    expect(res.status).toBe(200);
    expect(res.body.provider).toBe("mock-provider");
    expect(res.body.results).toHaveLength(2);
    expect(res.body.results[0].firstName).toBe("Bob");
    expect(res.body.results[0].matchScore).toBe(95);
    expect(res.body.results[1].firstName).toBe("Alice");
    expect(res.body.results[1].matchScore).toBe(30);
  });

  it("returns 502 when AI ranking fails", async () => {
    createMock.mockRejectedValue(new Error("model overloaded"));

    const res = await request(app)
      .post(`/api/jobs/${jobId}/head-hunting/search`)
      .set(...user.authHeader)
      .send({ keywords: "backend" });

    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/ranking/i);
  });
});
