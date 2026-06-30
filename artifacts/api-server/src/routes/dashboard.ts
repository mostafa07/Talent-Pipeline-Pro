import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  jobsTable,
  candidatesTable,
  applicationsTable,
  stagesTable,
  interviewsTable,
  activityTable,
  usersTable,
} from "@workspace/db";
import { and, count, eq, gte, isNull, lte, sql } from "drizzle-orm";
import {
  GetDashboardParams,
  GetDashboardResponse,
  GetActivityParams,
  GetActivityResponse,
} from "@workspace/api-zod";
import { iso, requireMember } from "../lib/ats";

const router: IRouter = Router();

router.get("/companies/:companyId/dashboard", async (req, res) => {
  const { companyId } = GetDashboardParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [{ openJobs }] = await db
    .select({ openJobs: count(jobsTable.id) })
    .from(jobsTable)
    .where(and(eq(jobsTable.companyId, companyId), eq(jobsTable.status, "open")));

  const [{ totalCandidates }] = await db
    .select({ totalCandidates: count(candidatesTable.id) })
    .from(candidatesTable)
    .where(
      and(
        eq(candidatesTable.companyId, companyId),
        isNull(candidatesTable.archivedAt),
      ),
    );

  const [{ activeApplications }] = await db
    .select({ activeApplications: count(applicationsTable.id) })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(
      and(
        eq(jobsTable.companyId, companyId),
        eq(applicationsTable.status, "active"),
      ),
    );

  const [{ hires }] = await db
    .select({
      hires: sql<number>`count(distinct ${candidatesTable.id})`.mapWith(Number),
    })
    .from(candidatesTable)
    .where(
      and(
        eq(candidatesTable.companyId, companyId),
        isNull(candidatesTable.archivedAt),
        sql`EXISTS (
          SELECT 1 FROM ${applicationsTable}
          WHERE ${applicationsTable.candidateId} = ${candidatesTable.id}
            AND ${applicationsTable.status} = 'hired'
        )`,
      ),
    );

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  const [{ interviewsThisWeek }] = await db
    .select({ interviewsThisWeek: count(interviewsTable.id) })
    .from(interviewsTable)
    .innerJoin(
      applicationsTable,
      eq(interviewsTable.applicationId, applicationsTable.id),
    )
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(
      and(
        eq(jobsTable.companyId, companyId),
        gte(interviewsTable.scheduledAt, weekStart),
        lte(interviewsTable.scheduledAt, weekEnd),
      ),
    );

  const stageRows = await db
    .select({
      name: stagesTable.name,
      total: count(applicationsTable.id),
    })
    .from(stagesTable)
    .innerJoin(jobsTable, eq(stagesTable.jobId, jobsTable.id))
    .leftJoin(
      applicationsTable,
      eq(applicationsTable.stageId, stagesTable.id),
    )
    .where(eq(jobsTable.companyId, companyId))
    .groupBy(stagesTable.name)
    .orderBy(sql`COUNT(${applicationsTable.id}) DESC`);

  const sourceRows = await db
    .select({
      source: applicationsTable.source,
      total: count(applicationsTable.id),
    })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(eq(jobsTable.companyId, companyId))
    .groupBy(applicationsTable.source);

  res.json(
    GetDashboardResponse.parse({
      openJobs: Number(openJobs),
      totalCandidates: Number(totalCandidates),
      activeApplications: Number(activeApplications),
      hires: Number(hires),
      interviewsThisWeek: Number(interviewsThisWeek),
      stageBreakdown: stageRows.map((s) => ({
        name: s.name,
        count: Number(s.total),
      })),
      sourceBreakdown: sourceRows.map((s) => ({
        source: s.source,
        count: Number(s.total),
      })),
    }),
  );
});

router.get("/companies/:companyId/activity", async (req, res) => {
  const { companyId } = GetActivityParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const rows = await db
    .select({
      activity: activityTable,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    })
    .from(activityTable)
    .leftJoin(usersTable, eq(activityTable.actorId, usersTable.id))
    .where(eq(activityTable.companyId, companyId))
    .orderBy(sql`${activityTable.createdAt} DESC`)
    .limit(30);

  res.json(
    GetActivityResponse.parse(
      rows.map((r) => ({
        id: String(r.activity.id),
        type: r.activity.type,
        message: r.activity.message,
        actorName:
          r.activity.actorName ??
          ([r.firstName, r.lastName].filter(Boolean).join(" ") || null),
        createdAt: iso(r.activity.createdAt),
      })),
    ),
  );
});

export default router;
