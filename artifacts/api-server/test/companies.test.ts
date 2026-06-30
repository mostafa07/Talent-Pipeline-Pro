import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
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

  it("lists only companies the user is a member of", async () => {
    const res = await request(app)
      .get("/api/companies")
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.every((c: { id: number }) => companyIds.includes(c.id))).toBe(
      true,
    );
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
});
