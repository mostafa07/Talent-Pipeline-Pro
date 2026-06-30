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
      status: "open" as const,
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
      status: "open" as const,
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
      status: "open" as const,
      description: "Harden our CI/CD and Kubernetes deployment pipelines.",
      requirements:
        "Deep Kubernetes, Terraform, and observability experience. Strong scripting. Security-minded.",
    },
    {
      title: "Frontend Engineer",
      department: "Engineering",
      location: "Austin, TX",
      employmentType: "full_time" as const,
      status: "open" as const,
      description:
        "Craft the operator dashboards and fleet-monitoring UI in React.",
      requirements:
        "3+ years React/TypeScript. Strong CSS and accessibility. Experience with real-time data and charting libraries.",
    },
    {
      title: "Robotics Software Intern",
      department: "Engineering",
      location: "Boston, MA",
      employmentType: "internship" as const,
      status: "draft" as const,
      description:
        "Support the perception team on data pipelines and tooling over the summer.",
      requirements:
        "Currently pursuing CS or robotics degree. Python proficiency. Coursework in ML or controls a plus.",
    },
    {
      title: "Talent Partner",
      department: "People",
      location: "Remote (US)",
      employmentType: "full_time" as const,
      status: "open" as const,
      description:
        "Own full-cycle recruiting for technical roles across the company.",
      requirements:
        "4+ years technical recruiting. Strong sourcing skills and candidate-experience focus.",
    },
    {
      title: "Account Executive",
      department: "Sales",
      location: "New York, NY",
      employmentType: "full_time" as const,
      status: "closed" as const,
      description: "Drive new-logo revenue for our enterprise automation suite.",
      requirements:
        "5+ years B2B SaaS sales. Track record closing six-figure deals. Comfortable with technical buyers.",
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
    {
      firstName: "Priya",
      lastName: "Sharma",
      email: "priya.sharma@example.com",
      phone: "+1 408 555 0110",
      currentTitle: "Frontend Engineer",
      currentCompany: "Lumen Apps",
      location: "Austin, TX",
      linkedinUrl: "https://linkedin.com/in/priyasharma",
    },
    {
      firstName: "Marcus",
      lastName: "Johnson",
      email: "marcus.johnson@example.com",
      phone: "+1 917 555 0188",
      currentTitle: "Enterprise Account Executive",
      currentCompany: "Vertex Cloud",
      location: "New York, NY",
      linkedinUrl: "https://linkedin.com/in/marcusjohnson",
    },
    {
      firstName: "Elena",
      lastName: "Rossi",
      email: "elena.rossi@example.com",
      phone: "+1 305 555 0173",
      currentTitle: "Technical Recruiter",
      currentCompany: "TalentBridge",
      location: "Remote",
    },
    {
      firstName: "Kenji",
      lastName: "Tanaka",
      email: "kenji.tanaka@example.com",
      phone: "+1 650 555 0156",
      currentTitle: "Machine Learning Engineer",
      currentCompany: "Visionary AI",
      location: "San Jose, CA",
      linkedinUrl: "https://linkedin.com/in/kenjitanaka",
    },
    {
      firstName: "Grace",
      lastName: "Adebayo",
      email: "grace.adebayo@example.com",
      currentTitle: "Product Designer",
      currentCompany: "Canvas Studio",
      location: "Remote",
    },
  ];

  const candidates = await db
    .insert(candidatesTable)
    .values(candidatesSeed.map((c) => ({ ...c, companyId: company.id })))
    .returning();

  // Give several candidates resumes on file; Maya has two versions on record.
  await db.insert(resumesTable).values([
    {
      candidateId: candidates[0].id,
      fileName: "maya_patel_resume_v1.pdf",
      version: 1,
      content:
        "Staff Software Engineer with 7 years building distributed backend systems in TypeScript and Go at Nimbus Labs.",
    },
    {
      candidateId: candidates[0].id,
      fileName: "maya_patel_resume_v2.pdf",
      version: 2,
      content:
        "Staff Software Engineer with 8 years building distributed backend systems in TypeScript and Go. Led migration to event-driven architecture at Nimbus Labs. Expert in PostgreSQL, Kafka, and AWS.",
    },
    {
      candidateId: candidates[1].id,
      fileName: "diego_fernandez_resume.pdf",
      content:
        "Backend engineer, 4 years Node.js and PostgreSQL. Built REST and gRPC services at Orbit Systems. Interested in robotics and real-time systems.",
    },
    {
      candidateId: candidates[2].id,
      fileName: "sarah_kim_portfolio.pdf",
      content:
        "Senior Product Designer with 6 years designing data-dense operator tools. Led design system work at Bright UX.",
    },
    {
      candidateId: candidates[6].id,
      fileName: "priya_sharma_resume.pdf",
      content:
        "Frontend Engineer, 3 years React/TypeScript. Built real-time dashboards and charting at Lumen Apps.",
    },
    {
      candidateId: candidates[9].id,
      fileName: "kenji_tanaka_resume.pdf",
      content:
        "ML Engineer with perception and computer-vision experience at Visionary AI. Python, PyTorch, and data pipelines.",
    },
  ]);

  let totalApplications = 0;
  let totalInterviews = 0;
  let totalFeedback = 0;

  const sources = ["linkedin", "referral", "portal", "agency", "other"] as const;
  const interviewTypes = ["phone", "video", "onsite", "technical"] as const;

  let jobIndex = 0;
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

    // Draft roles have no candidates in the pipeline yet.
    if (jobSeed.status === "draft") {
      jobIndex++;
      continue;
    }

    // Rotate through the candidate pool so every job gets a varied slate.
    const poolSize = 4 + (jobIndex % 2); // 4 or 5 candidates per job
    const pool_ = Array.from(
      { length: poolSize },
      (_, k) => candidates[(jobIndex * 2 + k) % candidates.length],
    );

    let i = 0;
    for (const cand of pool_) {
      const stage = stages[i % stages.length];
      const isFinalStage = stage.isFinal;
      const status = isFinalStage
        ? i % 2 === 0
          ? "hired"
          : "rejected"
        : "active";
      const [application] = await db
        .insert(applicationsTable)
        .values({
          jobId: job.id,
          candidateId: cand.id,
          stageId: stage.id,
          source: sources[(jobIndex + i) % sources.length],
          status,
          rating: 2 + ((i + jobIndex) % 4),
          aiScore: 62 + ((i * 9 + jobIndex * 5) % 35),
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
        const upcoming = i % 2 === 0;
        await db.insert(interviewsTable).values({
          applicationId: application.id,
          scheduledAt: new Date(
            Date.now() + (upcoming ? 3 : -4) * 24 * 60 * 60 * 1000,
          ),
          type: interviewTypes[(i + jobIndex) % interviewTypes.length],
          status: upcoming ? "scheduled" : "completed",
          interviewerName: actorName,
          location: "Google Meet",
          notes: "Focus on system design and past project ownership.",
        });
        totalInterviews++;

        if (!upcoming) {
          await db.insert(feedbackTable).values({
            applicationId: application.id,
            authorId: user.id,
            rating: 3 + (i % 3),
            recommendation:
              i % 3 === 0 ? "hire" : i % 3 === 1 ? "maybe" : "no_hire",
            comment:
              "Communicated clearly and demonstrated strong fundamentals. Would be a good addition to the team.",
          });
          totalFeedback++;
        }
      }

      i++;
    }
    jobIndex++;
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
