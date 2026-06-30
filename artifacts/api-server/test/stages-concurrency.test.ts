import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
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

describe("concurrent stage creation", () => {
  let user: TestUser;
  let companyId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Stages Concurrency Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("assigns unique, contiguous positions under concurrent creation", async () => {
    // A fresh job created directly (not via POST /jobs) has no default stages,
    // so auto-computed positions start at 0.
    const job = await createJobDirect(companyId, "Concurrency Role");

    const CONCURRENT = 12;
    const responses = await Promise.all(
      Array.from({ length: CONCURRENT }, (_, i) =>
        request(app)
          .post(`/api/jobs/${job.id}/stages`)
          .set(...user.authHeader)
          .send({ name: `Stage ${i}`, color: "#6366f1", isFinal: false }),
      ),
    );

    for (const res of responses) {
      expect(res.status).toBe(201);
    }

    const list = await request(app)
      .get(`/api/jobs/${job.id}/stages`)
      .set(...user.authHeader);
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(CONCURRENT);

    const positions = (list.body as Array<{ position: number }>)
      .map((s) => s.position)
      .sort((a, b) => a - b);

    // Positions must be unique...
    expect(new Set(positions).size).toBe(CONCURRENT);
    // ...and contiguous from 0..n-1.
    expect(positions).toEqual(Array.from({ length: CONCURRENT }, (_, i) => i));
  });
});
