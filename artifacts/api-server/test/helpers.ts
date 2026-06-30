import crypto from "crypto";
import {
  db,
  usersTable,
  companiesTable,
  membersTable,
  jobsTable,
  candidatesTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { createSession } from "../src/lib/auth";

export interface TestUser {
  id: string;
  email: string;
  sid: string;
  authHeader: [string, string];
}

export async function createTestUser(): Promise<TestUser> {
  const email = `test_${crypto.randomBytes(8).toString("hex")}@example.test`;
  const [user] = await db
    .insert(usersTable)
    .values({
      email,
      firstName: "Test",
      lastName: "User",
    })
    .returning();

  const sid = await createSession({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImageUrl: user.profileImageUrl,
    },
    access_token: "test-access-token",
  });

  return {
    id: user.id,
    email,
    sid,
    authHeader: ["Authorization", `Bearer ${sid}`],
  };
}

export async function deleteTestUser(userId: string): Promise<void> {
  // Companies created in tests cascade-delete their jobs/candidates/etc.
  // Members reference both user and company with cascade, so deleting the
  // user removes their memberships; we delete companies explicitly below.
  await db.delete(usersTable).where(eq(usersTable.id, userId));
}

export async function deleteCompany(companyId: number): Promise<void> {
  await db.delete(companiesTable).where(eq(companiesTable.id, companyId));
}

export async function createCompanyDirect(
  name: string,
): Promise<{ id: number }> {
  const [company] = await db
    .insert(companiesTable)
    .values({ name })
    .returning({ id: companiesTable.id });
  return company;
}

export async function addMemberDirect(
  companyId: number,
  userId: string,
  role: "admin" | "recruiter" | "interviewer" = "admin",
): Promise<void> {
  await db.insert(membersTable).values({ companyId, userId, role });
}

export async function createJobDirect(
  companyId: number,
  title: string,
): Promise<{ id: number }> {
  const [job] = await db
    .insert(jobsTable)
    .values({ companyId, title })
    .returning({ id: jobsTable.id });
  return job;
}

export async function createCandidateDirect(
  companyId: number,
  firstName: string,
  lastName: string,
): Promise<{ id: number }> {
  const [candidate] = await db
    .insert(candidatesTable)
    .values({ companyId, firstName, lastName })
    .returning({ id: candidatesTable.id });
  return candidate;
}
