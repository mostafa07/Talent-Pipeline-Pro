import type { Request, Response } from "express";
import { db } from "@workspace/db";
import {
  membersTable,
  jobsTable,
  candidatesTable,
  applicationsTable,
  companiesTable,
} from "@workspace/db";
import { and, eq, ilike, ne } from "drizzle-orm";

export function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function isoNullable(
  value: Date | string | null | undefined,
): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function requireUserId(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return req.user.id;
}

export async function getMembership(userId: string, companyId: number) {
  const rows = await db
    .select()
    .from(membersTable)
    .where(
      and(eq(membersTable.userId, userId), eq(membersTable.companyId, companyId)),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Whether a company is the shared demo workspace. The demo is open to every
 * logged-in user (full edit access) and is identified by a durable flag, never
 * by name. Real companies always return false so multi-tenant isolation holds.
 */
export async function isDemoCompany(companyId: number): Promise<boolean> {
  const [row] = await db
    .select({ isDemo: companiesTable.isDemo })
    .from(companiesTable)
    .where(eq(companiesTable.id, companyId))
    .limit(1);
  return (row?.isDemo ?? 0) === 1;
}

export async function requireMember(
  req: Request,
  res: Response,
  companyId: number | null | undefined,
): Promise<{ userId: string; role: string } | null> {
  const userId = requireUserId(req, res);
  if (!userId) return null;
  if (!companyId) {
    res.status(404).json({ error: "Not found" });
    return null;
  }
  const member = await getMembership(userId, companyId);
  if (member) {
    // Inside the shared demo workspace everyone gets full (admin) access so
    // they can fully explore the product, regardless of their stored role.
    if (member.role !== "admin" && (await isDemoCompany(companyId))) {
      return { userId, role: "admin" };
    }
    return { userId, role: member.role };
  }
  // Any logged-in user is treated as an admin of the shared demo workspace,
  // even without a members row. This is the single chokepoint, so it unlocks
  // create/edit/delete plus PRO/admin variants for the demo only.
  if (await isDemoCompany(companyId)) {
    return { userId, role: "admin" };
  }
  res.status(403).json({ error: "You are not a member of this company" });
  return null;
}

export async function findCandidateByEmail(
  companyId: number,
  email: string | null | undefined,
  excludeCandidateId?: number,
): Promise<{
  id: number;
  firstName: string;
  lastName: string;
} | null> {
  const trimmed = email?.trim();
  if (!trimmed) return null;
  const rows = await db
    .select({
      id: candidatesTable.id,
      firstName: candidatesTable.firstName,
      lastName: candidatesTable.lastName,
    })
    .from(candidatesTable)
    .where(
      and(
        eq(candidatesTable.companyId, companyId),
        ilike(candidatesTable.email, trimmed),
        excludeCandidateId !== undefined
          ? ne(candidatesTable.id, excludeCandidateId)
          : undefined,
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function companyIdForJob(jobId: number): Promise<number | null> {
  const rows = await db
    .select({ companyId: jobsTable.companyId })
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId))
    .limit(1);
  return rows[0]?.companyId ?? null;
}

export async function companyIdForCandidate(
  candidateId: number,
): Promise<number | null> {
  const rows = await db
    .select({ companyId: candidatesTable.companyId })
    .from(candidatesTable)
    .where(eq(candidatesTable.id, candidateId))
    .limit(1);
  return rows[0]?.companyId ?? null;
}

export async function getCompanyPlan(
  companyId: number,
): Promise<"free" | "pro"> {
  const [row] = await db
    .select({ plan: companiesTable.plan })
    .from(companiesTable)
    .where(eq(companiesTable.id, companyId))
    .limit(1);
  return (row?.plan as "free" | "pro" | undefined) ?? "free";
}

/**
 * Like requireMember, but additionally enforces the company is on the PRO plan.
 * Responds with a structured 403 upsell error when the company is on free.
 */
export async function requireProMember(
  req: Request,
  res: Response,
  companyId: number | null | undefined,
): Promise<{ userId: string; role: string } | null> {
  const member = await requireMember(req, res, companyId);
  if (!member) return null;
  const plan = await getCompanyPlan(companyId as number);
  if (plan !== "pro") {
    res.status(403).json({
      error: "This feature requires the PRO plan.",
      code: "upgrade_required",
      plan,
    });
    return null;
  }
  return member;
}

/**
 * Like requireMember, but additionally enforces the admin role (for billing).
 */
export async function requireAdminMember(
  req: Request,
  res: Response,
  companyId: number | null | undefined,
): Promise<{ userId: string; role: string } | null> {
  const member = await requireMember(req, res, companyId);
  if (!member) return null;
  if (member.role !== "admin") {
    res.status(403).json({ error: "Only admins can manage billing" });
    return null;
  }
  return member;
}

export async function companyIdForApplication(
  applicationId: number,
): Promise<{ companyId: number; jobId: number; candidateId: number } | null> {
  const rows = await db
    .select({
      companyId: jobsTable.companyId,
      jobId: applicationsTable.jobId,
      candidateId: applicationsTable.candidateId,
    })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(eq(applicationsTable.id, applicationId))
    .limit(1);
  return rows[0] ?? null;
}
