import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  companiesTable,
  membersTable,
  usersTable,
  invitationsTable,
  memberRoleEnum,
} from "@workspace/db";
import { and, eq, inArray } from "drizzle-orm";
import {
  ListCompaniesResponse,
  CreateCompanyBody,
  CreateCompanyResponse,
  GetCompanyParams,
  GetCompanyResponse,
  UpdateCompanyParams,
  UpdateCompanyBody,
  UpdateCompanyResponse,
  ListMembersParams,
  ListMembersResponse,
  AddMemberParams,
  AddMemberBody,
  AddMemberResponse,
  UpdateMemberParams,
  UpdateMemberBody,
  UpdateMemberResponse,
  RemoveMemberParams,
  RemoveMemberResponse,
  ListInvitationsParams,
  ListInvitationsResponse,
  CancelInvitationParams,
  CancelInvitationResponse,
} from "@workspace/api-zod";
import { iso, requireMember, requireUserId } from "../lib/ats";

const router: IRouter = Router();

type MemberRole = (typeof memberRoleEnum.enumValues)[number];

function parseRole(value: unknown): MemberRole | null {
  return (memberRoleEnum.enumValues as readonly string[]).includes(
    value as string,
  )
    ? (value as MemberRole)
    : null;
}

router.get("/companies", async (req, res) => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const memberships = await db
    .select({ companyId: membersTable.companyId, role: membersTable.role })
    .from(membersTable)
    .where(eq(membersTable.userId, userId));

  const roleByCompany = new Map(memberships.map((m) => [m.companyId, m.role]));

  // The shared demo workspace is visible to every logged-in user (even without
  // a membership) and is presented with an admin role so the UI exposes full
  // editing. Stored memberships still win for the user's own companies.
  const demoCompanies = await db
    .select({ id: companiesTable.id })
    .from(companiesTable)
    .where(eq(companiesTable.isDemo, 1));
  for (const demo of demoCompanies) {
    if (!roleByCompany.has(demo.id)) {
      roleByCompany.set(demo.id, "admin");
    }
  }

  const companyIds = Array.from(roleByCompany.keys());
  if (companyIds.length === 0) {
    res.json(ListCompaniesResponse.parse([]));
    return;
  }

  const companies = await db
    .select()
    .from(companiesTable)
    .where(inArray(companiesTable.id, companyIds));

  const data = companies.map((c) => ({
    id: c.id,
    name: c.name,
    industry: c.industry,
    website: c.website,
    logoUrl: c.logoUrl,
    plan: c.plan,
    // Everyone gets full edit access in the demo regardless of stored role.
    role: c.isDemo === 1 ? "admin" : roleByCompany.get(c.id) ?? null,
    isDemo: c.isDemo === 1,
    createdAt: iso(c.createdAt),
  }));
  res.json(ListCompaniesResponse.parse(data));
});

router.post("/companies", async (req, res) => {
  const userId = requireUserId(req, res);
  if (!userId) return;
  const body = CreateCompanyBody.parse(req.body);

  const [company] = await db
    .insert(companiesTable)
    .values({
      name: body.name,
      industry: body.industry,
      website: body.website,
      logoUrl: body.logoUrl,
    })
    .returning();

  await db.insert(membersTable).values({
    companyId: company.id,
    userId,
    role: "admin",
  });

  res.status(201).json(
    CreateCompanyResponse.parse({
      id: company.id,
      name: company.name,
      industry: company.industry,
      website: company.website,
      logoUrl: company.logoUrl,
      plan: company.plan,
      role: "admin",
      isDemo: company.isDemo === 1,
      createdAt: iso(company.createdAt),
    }),
  );
});

router.get("/companies/:companyId", async (req, res) => {
  const { companyId } = GetCompanyParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const [company] = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.id, companyId))
    .limit(1);
  if (!company) {
    res.status(404).json({ error: "Company not found" });
    return;
  }

  res.json(
    GetCompanyResponse.parse({
      id: company.id,
      name: company.name,
      industry: company.industry,
      website: company.website,
      logoUrl: company.logoUrl,
      plan: company.plan,
      role: member.role,
      isDemo: company.isDemo === 1,
      createdAt: iso(company.createdAt),
    }),
  );
});

router.patch("/companies/:companyId", async (req, res) => {
  const { companyId } = UpdateCompanyParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  if (member.role !== "admin") {
    res.status(403).json({ error: "Only admins can edit company details" });
    return;
  }
  const body = UpdateCompanyBody.parse(req.body);

  const [company] = await db
    .update(companiesTable)
    .set({
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.industry !== undefined ? { industry: body.industry } : {}),
      ...(body.website !== undefined ? { website: body.website } : {}),
      ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
    })
    .where(eq(companiesTable.id, companyId))
    .returning();

  res.json(
    UpdateCompanyResponse.parse({
      id: company.id,
      name: company.name,
      industry: company.industry,
      website: company.website,
      logoUrl: company.logoUrl,
      plan: company.plan,
      role: member.role,
      isDemo: company.isDemo === 1,
      createdAt: iso(company.createdAt),
    }),
  );
});

router.get("/companies/:companyId/members", async (req, res) => {
  const { companyId } = ListMembersParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const rows = await db
    .select({
      id: membersTable.id,
      companyId: membersTable.companyId,
      userId: membersTable.userId,
      role: membersTable.role,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(membersTable)
    .innerJoin(usersTable, eq(membersTable.userId, usersTable.id))
    .where(eq(membersTable.companyId, companyId));

  res.json(ListMembersResponse.parse(rows));
});

router.post("/companies/:companyId/members", async (req, res) => {
  const { companyId } = AddMemberParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  if (member.role !== "admin") {
    res.status(403).json({ error: "Only admins can add members" });
    return;
  }
  const body = AddMemberBody.parse(req.body);

  const role = parseRole(body.role);
  if (!role) {
    res.status(400).json({
      error: "Invalid role. Must be one of: admin, recruiter, interviewer",
    });
    return;
  }

  const email = body.email.trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: "Email is required" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user) {
    const [invite] = await db
      .insert(invitationsTable)
      .values({ companyId, email, role })
      .onConflictDoUpdate({
        target: [invitationsTable.companyId, invitationsTable.email],
        set: { role },
      })
      .returning();

    res.status(201).json(
      AddMemberResponse.parse({
        status: "invited",
        id: invite.id,
        companyId: invite.companyId,
        userId: null,
        role: invite.role,
        email: invite.email,
        firstName: null,
        lastName: null,
        profileImageUrl: null,
      }),
    );
    return;
  }

  const existing = await db
    .select()
    .from(membersTable)
    .where(
      and(
        eq(membersTable.companyId, companyId),
        eq(membersTable.userId, user.id),
      ),
    )
    .limit(1);

  let row = existing[0];
  if (row) {
    [row] = await db
      .update(membersTable)
      .set({ role })
      .where(eq(membersTable.id, row.id))
      .returning();
  } else {
    [row] = await db
      .insert(membersTable)
      .values({
        companyId,
        userId: user.id,
        role,
      })
      .returning();
  }

  res.status(201).json(
    AddMemberResponse.parse({
      status: "member",
      id: row.id,
      companyId: row.companyId,
      userId: row.userId,
      role: row.role,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImageUrl: user.profileImageUrl,
    }),
  );
});

router.patch("/companies/:companyId/members/:memberId", async (req, res) => {
  const { companyId, memberId } = UpdateMemberParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  if (member.role !== "admin") {
    res.status(403).json({ error: "Only admins can change member roles" });
    return;
  }
  const body = UpdateMemberBody.parse(req.body);

  const role = parseRole(body.role);
  if (!role) {
    res.status(400).json({
      error: "Invalid role. Must be one of: admin, recruiter, interviewer",
    });
    return;
  }

  const [target] = await db
    .select()
    .from(membersTable)
    .where(
      and(
        eq(membersTable.id, memberId),
        eq(membersTable.companyId, companyId),
      ),
    )
    .limit(1);
  if (!target) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  if (target.role === "admin" && role !== "admin") {
    const admins = await db
      .select({ id: membersTable.id })
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.role, "admin"),
        ),
      );
    if (admins.length <= 1) {
      res
        .status(400)
        .json({ error: "Cannot remove the last admin's role" });
      return;
    }
  }

  const [row] = await db
    .update(membersTable)
    .set({ role })
    .where(eq(membersTable.id, target.id))
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, row.userId))
    .limit(1);

  res.json(
    UpdateMemberResponse.parse({
      id: row.id,
      companyId: row.companyId,
      userId: row.userId,
      role: row.role,
      email: user?.email ?? null,
      firstName: user?.firstName ?? null,
      lastName: user?.lastName ?? null,
      profileImageUrl: user?.profileImageUrl ?? null,
    }),
  );
});

router.delete("/companies/:companyId/members/:memberId", async (req, res) => {
  const { companyId, memberId } = RemoveMemberParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
  if (member.role !== "admin") {
    res.status(403).json({ error: "Only admins can remove members" });
    return;
  }

  const [target] = await db
    .select()
    .from(membersTable)
    .where(
      and(
        eq(membersTable.id, memberId),
        eq(membersTable.companyId, companyId),
      ),
    )
    .limit(1);
  if (!target) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  if (target.role === "admin") {
    const admins = await db
      .select({ id: membersTable.id })
      .from(membersTable)
      .where(
        and(
          eq(membersTable.companyId, companyId),
          eq(membersTable.role, "admin"),
        ),
      );
    if (admins.length <= 1) {
      res.status(400).json({ error: "Cannot remove the last admin" });
      return;
    }
  }

  await db.delete(membersTable).where(eq(membersTable.id, target.id));

  res.json(RemoveMemberResponse.parse({ success: true }));
});

router.get("/companies/:companyId/invitations", async (req, res) => {
  const { companyId } = ListInvitationsParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;

  const rows = await db
    .select()
    .from(invitationsTable)
    .where(eq(invitationsTable.companyId, companyId));

  res.json(
    ListInvitationsResponse.parse(
      rows.map((r) => ({
        id: r.id,
        companyId: r.companyId,
        email: r.email,
        role: r.role,
        createdAt: iso(r.createdAt),
      })),
    ),
  );
});

router.delete(
  "/companies/:companyId/invitations/:invitationId",
  async (req, res) => {
    const { companyId, invitationId } = CancelInvitationParams.parse(
      req.params,
    );
    const member = await requireMember(req, res, companyId);
    if (!member) return;
    if (member.role !== "admin") {
      res.status(403).json({ error: "Only admins can cancel invitations" });
      return;
    }

    const [target] = await db
      .select()
      .from(invitationsTable)
      .where(
        and(
          eq(invitationsTable.id, invitationId),
          eq(invitationsTable.companyId, companyId),
        ),
      )
      .limit(1);
    if (!target) {
      res.status(404).json({ error: "Invitation not found" });
      return;
    }

    await db
      .delete(invitationsTable)
      .where(eq(invitationsTable.id, target.id));

    res.json(CancelInvitationResponse.parse({ success: true }));
  },
);

export default router;
