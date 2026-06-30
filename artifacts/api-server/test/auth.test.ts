import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app";
import { createTestUser, deleteTestUser, type TestUser } from "./helpers";

describe("auth", () => {
  const created: string[] = [];

  afterAll(async () => {
    for (const id of created) await deleteTestUser(id);
  });

  it("returns user null when unauthenticated", async () => {
    const res = await request(app).get("/api/auth/user");
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
  });

  it("returns the authenticated user with a valid session token", async () => {
    const user: TestUser = await createTestUser();
    created.push(user.id);

    const res = await request(app)
      .get("/api/auth/user")
      .set(...user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.user).not.toBeNull();
    expect(res.body.user.id).toBe(user.id);
    expect(res.body.user.email).toBe(user.email);
  });

  it("rejects protected routes without authentication", async () => {
    const res = await request(app).get("/api/companies");
    expect(res.status).toBe(401);
  });

  it("returns ok from the health endpoint", async () => {
    const res = await request(app).get("/api/healthz");
    expect(res.status).toBe(200);
  });
});
