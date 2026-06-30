import {
  db,
  pool,
  usersTable,
  companiesTable,
  membersTable,
  jobsTable,
  stagesTable,
  candidatesTable,
  resumesTable,
  applicationsTable,
  notesTable,
  interviewsTable,
  feedbackTable,
  activityTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";

const DEMO_COMPANY_NAME = "Acme Robotics (Demo)";

const DEFAULT_STAGES = [
  { name: "Applied", color: "#64748b", isFinal: 0 },
  { name: "Screening", color: "#6366f1", isFinal: 0 },
  { name: "Interview", color: "#8b5cf6", isFinal: 0 },
  { name: "Offer", color: "#f59e0b", isFinal: 0 },
  { name: "Hired", color: "#10b981", isFinal: 1 },
  { name: "Rejected", color: "#ef4444", isFinal: 1 },
] as const;

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    throw new Error("Refusing to run the demo seed in production.");
  }

  // Attach demo data to an existing user (the first user in the DB).
  // A user row only exists after logging in once via Replit Auth.
  const [user] = await db.select().from(usersTable).limit(1);
  if (!user) {
    throw new Error(
      "No users found. Log in to the app once (via Replit Auth) so a user row exists, then re-run the seed.",
    );
  }
  const actorName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email ||
    "Demo User";

  // Idempotency: remove any prior demo company for this name to avoid duplicates.
  const existing = await db
    .select()
    .from(companiesTable)
    .where(eq(companiesTable.name, DEMO_COMPANY_NAME));
  for (const c of existing) {
    await db.delete(companiesTable).where(eq(companiesTable.id, c.id));
  }

  console.log(`Seeding demo data for user ${actorName} (${user.id})...`);

  const [company] = await db
    .insert(companiesTable)
    .values({
      name: DEMO_COMPANY_NAME,
      industry: "Robotics & Automation",
      website: "https://acme-robotics.example.com",
    })
    .returning();

  await db.insert(membersTable).values({
    companyId: company.id,
    userId: user.id,
    role: "admin",
  });

  const jobsSeed = [
    {
      title: "Senior Backend Engineer",
      department: "Engineering",
      location: "Remote (US)",
      employmentType: "full_time" as const,
      description:
        "Build and scale the services that power our autonomous fleet platform.",
      requirements:
        "5+ years backend experience. Strong TypeScript/Node.js and PostgreSQL. Experience with distributed systems, message queues, and cloud infrastructure (AWS/GCP). Bonus: robotics or real-time systems.",
    },
    {
      title: "Product Designer",
      department: "Design",
      location: "New York, NY",
      employmentType: "full_time" as const,
      description:
        "Own the end-to-end design of operator-facing tooling for our robots.",
      requirements:
        "4+ years product design. Strong portfolio, Figma proficiency, and experience designing complex data-dense interfaces. Comfortable running user research.",
    },
    {
      title: "DevOps Engineer (Contract)",
      department: "Engineering",
      location: "Remote",
      employmentType: "contract" as const,
      description: "Harden our CI/CD and Kubernetes deployment pipelines.",
      requirements:
        "Deep Kubernetes, Terraform, and observability experience. Strong scripting. Security-minded.",
    },
  ];

  const candidatesSeed = [
    {
      firstName: "Maya",
      lastName: "Patel",
      email: "maya.patel@example.com",
      phone: "+1 415 555 0182",
      currentTitle: "Staff Software Engineer",
      currentCompany: "Nimbus Labs",
      location: "San Francisco, CA",
      linkedinUrl: "https://linkedin.com/in/mayapatel",
    },
    {
      firstName: "Diego",
      lastName: "Fernandez",
      email: "diego.fernandez@example.com",
      phone: "+1 512 555 0147",
      currentTitle: "Backend Engineer",
      currentCompany: "Orbit Systems",
      location: "Austin, TX",
      linkedinUrl: "https://linkedin.com/in/diegofernandez",
    },
    {
      firstName: "Sarah",
      lastName: "Kim",
      email: "sarah.kim@example.com",
      phone: "+1 206 555 0199",
      currentTitle: "Senior Product Designer",
      currentCompany: "Bright UX",
      location: "Seattle, WA",
      linkedinUrl: "https://linkedin.com/in/sarahkim",
    },
    {
      firstName: "Tom",
      lastName: "Nguyen",
      email: "tom.nguyen@example.com",
      phone: "+1 312 555 0123",
      currentTitle: "UI/UX Designer",
      currentCompany: "Pixel Forge",
      location: "Chicago, IL",
    },
    {
      firstName: "Aisha",
      lastName: "Hassan",
      email: "aisha.hassan@example.com",
      phone: "+1 646 555 0165",
      currentTitle: "Site Reliability Engineer",
      currentCompany: "CloudScale",
      location: "Remote",
      linkedinUrl: "https://linkedin.com/in/aishahassan",
    },
    {
      firstName: "Liam",
      lastName: "OConnor",
      email: "liam.oconnor@example.com",
      currentTitle: "Platform Engineer",
      currentCompany: "DataBridge",
      location: "Boston, MA",
    },
  ];

  const candidates = await db
    .insert(candidatesTable)
    .values(candidatesSeed.map((c) => ({ ...c, companyId: company.id })))
    .returning();

  // Give a couple of candidates a resume on file.
  await db.insert(resumesTable).values([
    {
      candidateId: candidates[0].id,
      fileName: "maya_patel_resume.pdf",
      content:
        "Staff Software Engineer with 8 years building distributed backend systems in TypeScript and Go. Led migration to event-driven architecture at Nimbus Labs. Expert in PostgreSQL, Kafka, and AWS.",
    },
    {
      candidateId: candidates[1].id,
      fileName: "diego_fernandez_resume.pdf",
      content:
        "Backend engineer, 4 years Node.js and PostgreSQL. Built REST and gRPC services at Orbit Systems. Interested in robotics and real-time systems.",
    },
  ]);

  let totalApplications = 0;
  let totalInterviews = 0;
  let totalFeedback = 0;

  for (const jobSeed of jobsSeed) {
    const [job] = await db
      .insert(jobsTable)
      .values({ ...jobSeed, companyId: company.id })
      .returning();

    const stages = await db
      .insert(stagesTable)
      .values(
        DEFAULT_STAGES.map((s, idx) => ({
          jobId: job.id,
          name: s.name,
          position: idx,
          color: s.color,
          isFinal: s.isFinal,
        })),
      )
      .returning();

    await db.insert(activityTable).values({
      companyId: company.id,
      type: "job_created",
      message: `Opened a new role: ${job.title}`,
      actorId: user.id,
      actorName,
    });

    // Pick candidates relevant to the role.
    let pool_: typeof candidates;
    if (jobSeed.department === "Design") {
      pool_ = candidates.filter((c) =>
        ["Sarah", "Tom"].includes(c.firstName),
      );
    } else if (jobSeed.title.includes("DevOps")) {
      pool_ = candidates.filter((c) =>
        ["Aisha", "Liam"].includes(c.firstName),
      );
    } else {
      pool_ = candidates.filter((c) =>
        ["Maya", "Diego"].includes(c.firstName),
      );
    }

    const stageCycle = [stages[0], stages[1], stages[2], stages[3]];
    let i = 0;
    for (const cand of pool_) {
      const stage = stageCycle[i % stageCycle.length];
      const [application] = await db
        .insert(applicationsTable)
        .values({
          jobId: job.id,
          candidateId: cand.id,
          stageId: stage.id,
          source: i % 2 === 0 ? "linkedin" : "referral",
          status: "active",
          rating: 3 + (i % 3),
          aiScore: 70 + ((i * 7) % 25),
          aiSummary: `${cand.firstName} brings relevant experience for the ${job.title} role. Strong technical background; recommend advancing through the pipeline.`,
        })
        .returning();
      totalApplications++;

      await db.insert(notesTable).values({
        applicationId: application.id,
        authorId: user.id,
        body: `Initial screen looks promising. ${cand.firstName} has solid experience at ${cand.currentCompany ?? "their current company"}.`,
      });

      await db.insert(activityTable).values({
        companyId: company.id,
        type: "application_created",
        message: `${cand.firstName} ${cand.lastName} applied for ${job.title}`,
        actorId: user.id,
        actorName,
      });

      // Candidates further along get an interview + feedback.
      if (i >= 1) {
        await db.insert(interviewsTable).values({
          applicationId: application.id,
          scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          type: "video",
          status: "scheduled",
          interviewerName: actorName,
          location: "Google Meet",
          notes: "Focus on system design and past project ownership.",
        });
        totalInterviews++;

        await db.insert(feedbackTable).values({
          applicationId: application.id,
          authorId: user.id,
          rating: 4,
          recommendation: "hire",
          comment:
            "Communicated clearly and demonstrated strong fundamentals. Would be a good addition to the team.",
        });
        totalFeedback++;
      }

      i++;
    }
  }

  console.log("Demo data seeded:");
  console.log(`  company:      ${company.name} (id ${company.id})`);
  console.log(`  jobs:         ${jobsSeed.length}`);
  console.log(`  candidates:   ${candidates.length}`);
  console.log(`  applications: ${totalApplications}`);
  console.log(`  interviews:   ${totalInterviews}`);
  console.log(`  feedback:     ${totalFeedback}`);
  console.log("\nSwitch to the company in the app to view it.");
}

main()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error(err);
    await pool.end();
    process.exit(1);
  });
