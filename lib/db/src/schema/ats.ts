import { sql } from "drizzle-orm";
import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const memberRoleEnum = pgEnum("member_role", [
  "admin",
  "recruiter",
  "interviewer",
]);

export const companyPlanEnum = pgEnum("company_plan", ["free", "pro"]);

export const jobStatusEnum = pgEnum("job_status", ["open", "closed", "draft"]);

export const employmentTypeEnum = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "internship",
]);

export const applicationSourceEnum = pgEnum("application_source", [
  "linkedin",
  "portal",
  "referral",
  "agency",
  "other",
]);

export const applicationStatusEnum = pgEnum("application_status", [
  "active",
  "hired",
  "rejected",
  "withdrawn",
]);

export const interviewTypeEnum = pgEnum("interview_type", [
  "phone",
  "video",
  "onsite",
  "technical",
]);

export const interviewStatusEnum = pgEnum("interview_status", [
  "scheduled",
  "completed",
  "cancelled",
]);

export const recommendationEnum = pgEnum("recommendation", [
  "hire",
  "no_hire",
  "maybe",
]);

export const emailTypeEnum = pgEnum("email_type", ["manual", "status_change"]);

export const emailStatusEnum = pgEnum("email_status", [
  "sent",
  "failed",
  "queued",
]);

export const screeningFlagEnum = pgEnum("screening_flag", [
  "recommended",
  "review",
  "unlikely",
]);

export type AiBreakdown = {
  skillsMatch: number;
  experienceMatch: number;
  strengths: string[];
  gaps: string[];
  recommendation: string;
};

export type ParsedResume = {
  skills: string[];
  yearsExperience: number | null;
  titles: string[];
  education: string[];
};

export const companiesTable = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  industry: varchar("industry"),
  website: varchar("website"),
  logoUrl: varchar("logo_url"),
  plan: companyPlanEnum("plan").notNull().default("free"),
  isDemo: integer("is_demo").notNull().default(0),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionStatus: varchar("subscription_status"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const membersTable = pgTable("members", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => companiesTable.id, { onDelete: "cascade" }),
  userId: varchar("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  role: memberRoleEnum("role").notNull().default("recruiter"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const invitationsTable = pgTable(
  "invitations",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id")
      .notNull()
      .references(() => companiesTable.id, { onDelete: "cascade" }),
    email: varchar("email").notNull(),
    role: memberRoleEnum("role").notNull().default("recruiter"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [unique().on(table.companyId, table.email)],
);

export const jobsTable = pgTable("jobs", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => companiesTable.id, { onDelete: "cascade" }),
  title: varchar("title").notNull(),
  department: varchar("department"),
  location: varchar("location"),
  employmentType: employmentTypeEnum("employment_type")
    .notNull()
    .default("full_time"),
  description: text("description"),
  requirements: text("requirements"),
  status: jobStatusEnum("status").notNull().default("open"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const stagesTable = pgTable(
  "stages",
  {
    id: serial("id").primaryKey(),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobsTable.id, { onDelete: "cascade" }),
    name: varchar("name").notNull(),
    position: integer("position").notNull().default(0),
    color: varchar("color").notNull().default("#6366f1"),
    isFinal: integer("is_final").notNull().default(0),
    notifyOnMove: integer("notify_on_move").notNull().default(1),
  },
  (table) => [
    uniqueIndex("stages_job_id_position_unique").on(
      table.jobId,
      table.position,
    ),
  ],
);

export const candidatesTable = pgTable(
  "candidates",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id")
      .notNull()
      .references(() => companiesTable.id, { onDelete: "cascade" }),
    firstName: varchar("first_name").notNull(),
    lastName: varchar("last_name").notNull(),
    email: varchar("email"),
    phone: varchar("phone"),
    currentTitle: varchar("current_title"),
    currentCompany: varchar("current_company"),
    location: varchar("location"),
    linkedinUrl: varchar("linkedin_url"),
    avatarUrl: varchar("avatar_url"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("candidates_company_email_lower_unique")
      .on(table.companyId, sql`lower(${table.email})`)
      .where(sql`${table.email} IS NOT NULL`),
  ],
);

export const resumesTable = pgTable("resumes", {
  id: serial("id").primaryKey(),
  candidateId: integer("candidate_id")
    .notNull()
    .references(() => candidatesTable.id, { onDelete: "cascade" }),
  fileName: varchar("file_name").notNull(),
  fileUrl: varchar("file_url"),
  content: text("content"),
  version: integer("version").notNull().default(1),
  parsedSkills: jsonb("parsed_skills").$type<string[]>(),
  parsedYearsExperience: integer("parsed_years_experience"),
  parsedTitles: jsonb("parsed_titles").$type<string[]>(),
  parsedEducation: jsonb("parsed_education").$type<string[]>(),
  parsedAt: timestamp("parsed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const applicationsTable = pgTable("applications", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobsTable.id, { onDelete: "cascade" }),
  candidateId: integer("candidate_id")
    .notNull()
    .references(() => candidatesTable.id, { onDelete: "cascade" }),
  stageId: integer("stage_id")
    .notNull()
    .references(() => stagesTable.id, { onDelete: "cascade" }),
  source: applicationSourceEnum("source").notNull().default("portal"),
  status: applicationStatusEnum("status").notNull().default("active"),
  rating: integer("rating"),
  aiScore: integer("ai_score"),
  aiSummary: text("ai_summary"),
  aiBreakdown: jsonb("ai_breakdown").$type<AiBreakdown>(),
  aiInputFingerprint: text("ai_input_fingerprint"),
  screeningFlag: screeningFlagEnum("screening_flag"),
  position: integer("position").notNull().default(0),
  appliedAt: timestamp("applied_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const notesTable = pgTable("notes", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => applicationsTable.id, { onDelete: "cascade" }),
  authorId: varchar("author_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const interviewsTable = pgTable("interviews", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => applicationsTable.id, { onDelete: "cascade" }),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  type: interviewTypeEnum("type").notNull().default("video"),
  status: interviewStatusEnum("status").notNull().default("scheduled"),
  location: varchar("location"),
  interviewerName: varchar("interviewer_name"),
  notes: text("notes"),
});

export const feedbackTable = pgTable("feedback", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => applicationsTable.id, { onDelete: "cascade" }),
  authorId: varchar("author_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  rating: integer("rating").notNull().default(3),
  recommendation: recommendationEnum("recommendation").notNull().default("maybe"),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const emailsTable = pgTable("emails", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => applicationsTable.id, { onDelete: "cascade" }),
  subject: varchar("subject").notNull(),
  body: text("body").notNull(),
  type: emailTypeEnum("type").notNull().default("manual"),
  status: emailStatusEnum("status").notNull().default("sent"),
  toEmail: varchar("to_email").notNull(),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const candidateAccountsTable = pgTable("candidate_accounts", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull().unique(),
  passwordHash: varchar("password_hash").notNull(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  phone: varchar("phone"),
  currentTitle: varchar("current_title"),
  currentCompany: varchar("current_company"),
  location: varchar("location"),
  linkedinUrl: varchar("linkedin_url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const activityTable = pgTable("activity", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .notNull()
    .references(() => companiesTable.id, { onDelete: "cascade" }),
  type: varchar("type").notNull(),
  message: text("message").notNull(),
  actorId: varchar("actor_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  actorName: varchar("actor_name"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Company = typeof companiesTable.$inferSelect;
export type Member = typeof membersTable.$inferSelect;
export type Invitation = typeof invitationsTable.$inferSelect;
export type Job = typeof jobsTable.$inferSelect;
export type Stage = typeof stagesTable.$inferSelect;
export type Candidate = typeof candidatesTable.$inferSelect;
export type Resume = typeof resumesTable.$inferSelect;
export type Application = typeof applicationsTable.$inferSelect;
export type Note = typeof notesTable.$inferSelect;
export type Interview = typeof interviewsTable.$inferSelect;
export type Feedback = typeof feedbackTable.$inferSelect;
export type EmailMessage = typeof emailsTable.$inferSelect;
export type Activity = typeof activityTable.$inferSelect;
export type CandidateAccount = typeof candidateAccountsTable.$inferSelect;
