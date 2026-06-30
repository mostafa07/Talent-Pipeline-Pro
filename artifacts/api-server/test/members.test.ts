import { describe, it, expect, beforeAll, afterAll } from "vitest";
import crypto from "crypto";
import request from "supertest";
import app from "../src/app";
import { db, usersTable, membersTable, invitationsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  type TestUser,
} from "./helpers";

describe("team management and invitations", () => {
  let admin: TestUser;
  let existingUser: TestUser;
  let recruiter: TestUser;
  let companyId: number;
  const createdInviteEmails: string[] = [];

  beforeAll(async () => {
    admin = await createTestUser();
    existingUser = await createTestUser();
    recruiter = await createTestUser();
    const company = await createCompanyDirect("Members Test Co");
    companyId = company.id;
    await addMemberDirect(companyId, admin.id, "admin");
    await addMemberDirect(companyId, recruiter.id, "recruiter");
  });

  afterAll(async () => {
    for (const email of createdInviteEmails) {
      await db.delete(invitationsTable).where(eq(invitationsTable.email, email));
    }
    await deleteCompany(companyId);
    await deleteTestUser(admin.id);
    await deleteTestUser(existingUser.id);
    await deleteTestUser(recruiter.id);
  });

  it("adds an existing user as a member", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/members`)
      .set(...admin.authHeader)
      .send({ email: existingUser.email, role: "interviewer" });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("member");
    expect(res.body.role).toBe("interviewer");
    expect(res.body.userId).toBe(existingUser.id);
  });

  it("rejects an invalid role with a 400", async () => {
    const res = await request(app)
      .post(`/api/companies/${companyId}/members`)
      .set(...admin.authHeader)
      .send({ email: existingUser.email, role: "superadmin" });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid role/i);
  });

  it("stores a pending invitation for an unknown email", async () => {
    const inviteEmail = `invitee_${crypto.randomBytes(6).toString("hex")}@example.test`;
    createdInviteEmails.push(inviteEmail);

    const res = await request(app)
      .post(`/api/companies/${companyId}/members`)
      .set(...admin.authHeader)
      .send({ email: inviteEmail, role: "recruiter" });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("invited");
    expect(res.body.userId).toBeNull();

    const list = await request(app)
      .get(`/api/companies/${companyId}/invitations`)
      .set(...admin.authHeader);
    expect(list.status).toBe(200);
    expect(list.body.some((i: { email: string }) => i.email === inviteEmail)).toBe(
      true,
    );
  });

  it("applies a pending invitation when that user first signs in", async () => {
    const inviteEmail = `firstlogin_${crypto.randomBytes(6).toString("hex")}@example.test`;
    createdInviteEmails.push(inviteEmail);

    const invite = await request(app)
      .post(`/api/companies/${companyId}/members`)
      .set(...admin.authHeader)
      .send({ email: inviteEmail, role: "interviewer" });
    expect(invite.status).toBe(201);

    // Simulate first sign-in by upserting the user, mirroring the auth flow.
    const newUserId = crypto.randomUUID();
    await db
      .insert(usersTable)
      .values({ id: newUserId, email: inviteEmail, firstName: "New" });

    // Re-run the invitation application logic via the login callback path is
    // not directly callable here, so we replicate it through addMember which
    // now finds the existing user; instead assert via the members endpoint
    // after triggering the auth upsert helper.
    const { applyPendingInvitationsForTest } = await import(
      "../src/lib/invitations"
    );
    await applyPendingInvitationsForTest(newUserId, inviteEmail);

    const membership = await db
      .select()
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.userId, newUserId),
        ),
      );
    expect(membership.length).toBe(1);
    expect(membership[0].role).toBe("interviewer");

    const remaining = await db
      .select()
      .from(invitationsTable)
      .where(eq(invitationsTable.email, inviteEmail));
    expect(remaining.length).toBe(0);

    await deleteTestUser(newUserId);
  });

  it("updates a member's role", async () => {
    const [target] = await db
      .select()
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.userId, existingUser.id),
        ),
      );

    const res = await request(app)
      .patch(`/api/companies/${companyId}/members/${target.id}`)
      .set(...admin.authHeader)
      .send({ role: "recruiter" });

    expect(res.status).toBe(200);
    expect(res.body.role).toBe("recruiter");
  });

  it("forbids non-admins from changing roles", async () => {
    const [target] = await db
      .select()
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.userId, existingUser.id),
        ),
      );

    const res = await request(app)
      .patch(`/api/companies/${companyId}/members/${target.id}`)
      .set(...recruiter.authHeader)
      .send({ role: "admin" });

    expect(res.status).toBe(403);
  });

  it("removes a member", async () => {
    const [target] = await db
      .select()
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.userId, existingUser.id),
        ),
      );

    const res = await request(app)
      .delete(`/api/companies/${companyId}/members/${target.id}`)
      .set(...admin.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const remaining = await db
      .select()
      .from(membersTable)
      .where(eq(membersTable.id, target.id));
    expect(remaining.length).toBe(0);
  });

  it("prevents removing the last admin", async () => {
    const [target] = await db
      .select()
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.userId, admin.id),
        ),
      );

    const res = await request(app)
      .delete(`/api/companies/${companyId}/members/${target.id}`)
      .set(...admin.authHeader);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/last admin/i);
  });
});
