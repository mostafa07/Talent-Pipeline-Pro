import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { companiesTable, membersTable, usersTable } from "@workspace/db";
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
} from "@workspace/api-zod";
import { iso, requireMember, requireUserId } from "../lib/ats";

const router: IRouter = Router();

router.get("/companies", async (req, res) => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const memberships = await db
    .select({ companyId: membersTable.companyId, role: membersTable.role })
    .from(membersTable)
    .where(eq(membersTable.userId, userId));

  if (memberships.length === 0) {
    res.json(ListCompaniesResponse.parse([]));
    return;
  }

  const roleByCompany = new Map(memberships.map((m) => [m.companyId, m.role]));
  const companies = await db
    .select()
    .from(companiesTable)
    .where(
      inArray(
        companiesTable.id,
        memberships.map((m) => m.companyId),
      ),
    );

  const data = companies.map((c) => ({
    id: c.id,
    name: c.name,
    industry: c.industry,
    website: c.website,
    logoUrl: c.logoUrl,
    role: roleByCompany.get(c.id) ?? null,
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
      role: "admin",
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
      role: member.role,
      createdAt: iso(company.createdAt),
    }),
  );
});

router.patch("/companies/:companyId", async (req, res) => {
  const { companyId } = UpdateCompanyParams.parse(req.params);
  const member = await requireMember(req, res, companyId);
  if (!member) return;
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
      role: member.role,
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

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, body.email))
    .limit(1);
  if (!user) {
    res
      .status(404)
      .json({ error: "No user with that email has signed in yet" });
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
      .set({ role: body.role as typeof row.role })
      .where(eq(membersTable.id, row.id))
      .returning();
  } else {
    [row] = await db
      .insert(membersTable)
      .values({
        companyId,
        userId: user.id,
        role: body.role as "admin" | "recruiter" | "interviewer",
      })
      .returning();
  }

  res.status(201).json(
    AddMemberResponse.parse({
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

export default router;
