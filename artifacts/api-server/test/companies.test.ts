import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, companiesTable } from "@workspace/db";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  type TestUser,
} from "./helpers";

describe("companies", () => {
  let user: TestUser;
  const companyIds: number[] = [];

  beforeAll(async () => {
    user = await createTestUser();
  });

  afterAll(async () => {
    for (const id of companyIds) await deleteCompany(id);
    await deleteTestUser(user.id);
  });

  it("creates a company and makes the creator an admin", async () => {
    const res = await request(app)
      .post("/api/companies")
      .set(...user.authHeader)
      .send({ name: "Test Co", industry: "Software" });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Test Co");
    expect(res.body.role).toBe("admin");
    companyIds.push(res.body.id);
  });

  it("lists the user's own companies (plus any shared demo workspace)", async () => {
    const res = await request(app)
      .get("/api/companies")
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    // The user's own companies must all appear. The list may also include the
    // shared demo workspace, which is intentionally visible to every user.
    const listedIds = res.body.map((c: { id: number }) => c.id);
    expect(companyIds.every((id) => listedIds.includes(id))).toBe(true);
  });

  it("updates a company", async () => {
    const companyId = companyIds[0];
    const res = await request(app)
      .patch(`/api/companies/${companyId}`)
      .set(...user.authHeader)
      .send({ industry: "Robotics" });

    expect(res.status).toBe(200);
    expect(res.body.industry).toBe("Robotics");
  });

  it("denies access to a company the user is not a member of", async () => {
    const other = await createTestUser();
    const res = await request(app)
      .get(`/api/companies/${companyIds[0]}`)
      .set(...other.authHeader);

    expect(res.status).toBe(403);
    await deleteTestUser(other.id);
  });

  it("shows the shared demo workspace to any user with admin access", async () => {
    const [demo] = await db
      .insert(companiesTable)
      .values({ name: "Shared Demo", isDemo: 1, plan: "pro" })
      .returning();
    const outsider = await createTestUser();

    try {
      const list = await request(app)
        .get("/api/companies")
        .set(...outsider.authHeader);
      expect(list.status).toBe(200);
      const demoEntry = list.body.find((c: { id: number }) => c.id === demo.id);
      expect(demoEntry).toBeDefined();
      expect(demoEntry.role).toBe("admin");
      expect(demoEntry.plan).toBe("pro");

      const detail = await request(app)
        .get(`/api/companies/${demo.id}`)
        .set(...outsider.authHeader);
      expect(detail.status).toBe(200);
      expect(detail.body.role).toBe("admin");
    } finally {
      await deleteTestUser(outsider.id);
      await deleteCompany(demo.id);
    }
  });
});
