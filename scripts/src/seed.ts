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
  emailsTable,
  activityTable,
} from "@workspace/db";
import { eq, or } from "drizzle-orm";

const DEMO_COMPANY_NAME = "Acme Robotics (Demo)";

const DEFAULT_STAGES = [
  { name: "Applied", color: "#64748b", isFinal: 0 },
  { name: "Screening", color: "#6366f1", isFinal: 0 },
  { name: "Interview", color: "#8b5cf6", isFinal: 0 },
  { name: "Offer", color: "#f59e0b", isFinal: 0 },
  { name: "Hired", color: "#10b981", isFinal: 1 },
  { name: "Rejected", color: "#ef4444", isFinal: 1 },
] as const;

// Sample teammates so the Team roster isn't empty and authorship looks real.
// These are synthetic users (prefixed ids) that never collide with real
// Replit Auth users, and they are never deleted between seed runs.
const TEAMMATES = [
  {
    id: "demo-teammate-alex",
    firstName: "Alex",
    lastName: "Rivera",
    email: "alex.rivera@acme-robotics.example.com",
    role: "admin" as const,
  },
  {
    id: "demo-teammate-jordan",
    firstName: "Jordan",
    lastName: "Lee",
    email: "jordan.lee@acme-robotics.example.com",
    role: "recruiter" as const,
  },
  {
    id: "demo-teammate-sam",
    firstName: "Sam",
    lastName: "Okafor",
    email: "sam.okafor@acme-robotics.example.com",
    role: "recruiter" as const,
  },
  {
    id: "demo-teammate-nina",
    firstName: "Nina",
    lastName: "Volkov",
    email: "nina.volkov@acme-robotics.example.com",
    role: "interviewer" as const,
  },
  {
    id: "demo-teammate-chen",
    firstName: "Wei",
    lastName: "Chen",
    email: "wei.chen@acme-robotics.example.com",
    role: "interviewer" as const,
  },
];

function teammateName(t: (typeof TEAMMATES)[number]): string {
  return `${t.firstName} ${t.lastName}`;
}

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
    title: "Staff Robotics Engineer",
    department: "Engineering",
    location: "Boston, MA",
    employmentType: "full_time" as const,
    status: "open" as const,
    description:
      "Lead motion planning and controls for our next-generation warehouse robots.",
    requirements:
      "8+ years robotics. Deep experience with ROS, motion planning, and real-time controls. Strong C++ and Python.",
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
    title: "Machine Learning Engineer",
    department: "Engineering",
    location: "San Jose, CA",
    employmentType: "full_time" as const,
    status: "open" as const,
    description:
      "Improve perception models for object detection and scene understanding.",
    requirements:
      "PyTorch and computer vision experience. Strong Python and data pipeline skills. ML deployment experience a plus.",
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
    title: "People Operations Coordinator",
    department: "People",
    location: "Remote (US)",
    employmentType: "part_time" as const,
    status: "open" as const,
    description:
      "Keep onboarding, scheduling, and HR operations running smoothly.",
    requirements:
      "2+ years in people ops or HR coordination. Highly organized and detail-oriented.",
  },
  {
    title: "Account Executive",
    department: "Sales",
    location: "New York, NY",
    employmentType: "full_time" as const,
    status: "open" as const,
    description: "Drive new-logo revenue for our enterprise automation suite.",
    requirements:
      "5+ years B2B SaaS sales. Track record closing six-figure deals. Comfortable with technical buyers.",
  },
  {
    title: "Customer Success Manager",
    department: "Customer Success",
    location: "Chicago, IL",
    employmentType: "full_time" as const,
    status: "open" as const,
    description:
      "Own enterprise customer relationships from onboarding to renewal.",
    requirements:
      "3+ years customer success in B2B SaaS. Strong communication and account-management skills.",
  },
  {
    title: "Marketing Manager",
    department: "Marketing",
    location: "Remote (US)",
    employmentType: "full_time" as const,
    status: "closed" as const,
    description: "Lead demand generation and product marketing campaigns.",
    requirements:
      "5+ years B2B marketing. Strong content and campaign-management experience.",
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
  {
    firstName: "Noah",
    lastName: "Williams",
    email: "noah.williams@example.com",
    phone: "+1 503 555 0144",
    currentTitle: "Robotics Engineer",
    currentCompany: "MoveLab",
    location: "Portland, OR",
    linkedinUrl: "https://linkedin.com/in/noahwilliams",
  },
  {
    firstName: "Sofia",
    lastName: "Garcia",
    email: "sofia.garcia@example.com",
    phone: "+1 213 555 0191",
    currentTitle: "Controls Engineer",
    currentCompany: "Helix Robotics",
    location: "Los Angeles, CA",
  },
  {
    firstName: "Daniel",
    lastName: "Cohen",
    email: "daniel.cohen@example.com",
    phone: "+1 617 555 0133",
    currentTitle: "DevOps Engineer",
    currentCompany: "Stackline",
    location: "Boston, MA",
    linkedinUrl: "https://linkedin.com/in/danielcohen",
  },
  {
    firstName: "Olivia",
    lastName: "Brown",
    email: "olivia.brown@example.com",
    currentTitle: "Customer Success Manager",
    currentCompany: "Renew Cloud",
    location: "Chicago, IL",
  },
  {
    firstName: "Hassan",
    lastName: "Ali",
    email: "hassan.ali@example.com",
    phone: "+1 469 555 0177",
    currentTitle: "Account Executive",
    currentCompany: "Pipeline Co",
    location: "Dallas, TX",
    linkedinUrl: "https://linkedin.com/in/hassanali",
  },
  {
    firstName: "Emma",
    lastName: "Schmidt",
    email: "emma.schmidt@example.com",
    phone: "+1 718 555 0102",
    currentTitle: "Marketing Manager",
    currentCompany: "Growthly",
    location: "Brooklyn, NY",
  },
  {
    firstName: "Lucas",
    lastName: "Martin",
    email: "lucas.martin@example.com",
    currentTitle: "ML Engineer",
    currentCompany: "DeepFrame",
    location: "Remote",
    linkedinUrl: "https://linkedin.com/in/lucasmartin",
  },
];

// Deterministic resumes (some candidates have versioned history).
const resumesSeed: Array<{
  candidateIndex: number;
  fileName: string;
  version?: number;
  content: string;
}> = [
  {
    candidateIndex: 0,
    fileName: "maya_patel_resume_v1.pdf",
    version: 1,
    content:
      "Staff Software Engineer with 7 years building distributed backend systems in TypeScript and Go at Nimbus Labs.",
  },
  {
    candidateIndex: 0,
    fileName: "maya_patel_resume_v2.pdf",
    version: 2,
    content:
      "Staff Software Engineer with 8 years building distributed backend systems in TypeScript and Go. Led migration to event-driven architecture at Nimbus Labs. Expert in PostgreSQL, Kafka, and AWS.",
  },
  {
    candidateIndex: 1,
    fileName: "diego_fernandez_resume.pdf",
    content:
      "Backend engineer, 4 years Node.js and PostgreSQL. Built REST and gRPC services at Orbit Systems. Interested in robotics and real-time systems.",
  },
  {
    candidateIndex: 2,
    fileName: "sarah_kim_portfolio.pdf",
    content:
      "Senior Product Designer with 6 years designing data-dense operator tools. Led design system work at Bright UX.",
  },
  {
    candidateIndex: 6,
    fileName: "priya_sharma_resume.pdf",
    content:
      "Frontend Engineer, 3 years React/TypeScript. Built real-time dashboards and charting at Lumen Apps.",
  },
  {
    candidateIndex: 9,
    fileName: "kenji_tanaka_resume_v1.pdf",
    version: 1,
    content:
      "ML Engineer with perception experience at Visionary AI. Python and PyTorch.",
  },
  {
    candidateIndex: 9,
    fileName: "kenji_tanaka_resume_v2.pdf",
    version: 2,
    content:
      "ML Engineer with perception and computer-vision experience at Visionary AI. Python, PyTorch, and production data pipelines. Shipped object-detection models to edge devices.",
  },
  {
    candidateIndex: 11,
    fileName: "noah_williams_resume.pdf",
    content:
      "Robotics Engineer, 5 years motion planning and ROS at MoveLab. C++ and Python. Built pick-and-place pipelines.",
  },
  {
    candidateIndex: 13,
    fileName: "daniel_cohen_resume.pdf",
    content:
      "DevOps Engineer, 6 years Kubernetes, Terraform, and observability at Stackline. Strong on CI/CD and security.",
  },
  {
    candidateIndex: 17,
    fileName: "lucas_martin_resume.pdf",
    content:
      "ML Engineer at DeepFrame. PyTorch, model deployment, and data pipelines.",
  },
];

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    throw new Error("Refusing to run the demo seed in production.");
  }

  // Idempotency: remove any prior demo company (by durable flag or legacy name)
  // so re-running refreshes the demo cleanly. Cascades clear all child data.
  const existing = await db
    .select({ id: companiesTable.id })
    .from(companiesTable)
    .where(
      or(
        eq(companiesTable.isDemo, 1),
        eq(companiesTable.name, DEMO_COMPANY_NAME),
      ),
    );
  for (const c of existing) {
    await db.delete(companiesTable).where(eq(companiesTable.id, c.id));
  }

  // Upsert the sample teammates (persist across runs; never deleted).
  for (const t of TEAMMATES) {
    await db
      .insert(usersTable)
      .values({
        id: t.id,
        email: t.email,
        firstName: t.firstName,
        lastName: t.lastName,
      })
      .onConflictDoUpdate({
        target: usersTable.id,
        set: { email: t.email, firstName: t.firstName, lastName: t.lastName },
      });
  }

  console.log("Seeding shared demo workspace...");

  const [company] = await db
    .insert(companiesTable)
    .values({
      name: DEMO_COMPANY_NAME,
      industry: "Robotics & Automation",
      website: "https://acme-robotics.example.com",
      isDemo: 1,
      plan: "pro",
    })
    .returning();

  // Team roster: every sample teammate is a member with a varied role.
  await db.insert(membersTable).values(
    TEAMMATES.map((t) => ({
      companyId: company.id,
      userId: t.id,
      role: t.role,
    })),
  );

  const recruiters = TEAMMATES.filter(
    (t) => t.role === "admin" || t.role === "recruiter",
  );
  const interviewers = TEAMMATES.filter((t) => t.role === "interviewer");

  const candidates = await db
    .insert(candidatesTable)
    .values(candidatesSeed.map((c) => ({ ...c, companyId: company.id })))
    .returning();

  await db.insert(resumesTable).values(
    resumesSeed.map((r) => ({
      candidateId: candidates[r.candidateIndex].id,
      fileName: r.fileName,
      version: r.version ?? 1,
      content: r.content,
    })),
  );

  let totalApplications = 0;
  let totalInterviews = 0;
  let totalFeedback = 0;
  let totalNotes = 0;
  let totalEmails = 0;
  let totalActivity = 0;

  const sources = ["linkedin", "referral", "portal", "agency", "other"] as const;
  const interviewTypes = ["phone", "video", "onsite", "technical"] as const;
  const day = 24 * 60 * 60 * 1000;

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

    const opener = recruiters[jobIndex % recruiters.length];
    await db.insert(activityTable).values({
      companyId: company.id,
      type: "job_created",
      message: `Opened a new role: ${job.title}`,
      actorId: opener.id,
      actorName: teammateName(opener),
    });
    totalActivity++;

    // Draft roles have no candidates in the pipeline yet.
    if (jobSeed.status === "draft") {
      jobIndex++;
      continue;
    }

    // Give every job a full slate that touches each pipeline stage, so the
    // Kanban board is populated across all columns.
    const poolSize = 6 + (jobIndex % 2); // 6 or 7 candidates per job
    const pool_ = Array.from(
      { length: poolSize },
      (_, k) => candidates[(jobIndex * 3 + k) % candidates.length],
    );

    let i = 0;
    for (const cand of pool_) {
      const stage = stages[i % stages.length];
      const isFinalStage = stage.isFinal === 1;
      const status = isFinalStage
        ? stage.name === "Hired"
          ? "hired"
          : "rejected"
        : "active";
      const recruiter = recruiters[(jobIndex + i) % recruiters.length];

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
        authorId: recruiter.id,
        body: `Initial screen looks promising. ${cand.firstName} has solid experience at ${cand.currentCompany ?? "their current company"}.`,
      });
      totalNotes++;

      await db.insert(activityTable).values({
        companyId: company.id,
        type: "application_created",
        message: `${cand.firstName} ${cand.lastName} applied for ${job.title}`,
        actorId: recruiter.id,
        actorName: teammateName(recruiter),
      });
      totalActivity++;

      // Candidates from Screening onward get an interview + (if past) feedback.
      if (i >= 1) {
        const upcoming = i % 2 === 0;
        const interviewer = interviewers[(jobIndex + i) % interviewers.length];
        await db.insert(interviewsTable).values({
          applicationId: application.id,
          scheduledAt: new Date(Date.now() + (upcoming ? 3 : -4) * day),
          type: interviewTypes[(i + jobIndex) % interviewTypes.length],
          status: upcoming ? "scheduled" : "completed",
          interviewerName: teammateName(interviewer),
          location: "Google Meet",
          notes: "Focus on system design and past project ownership.",
        });
        totalInterviews++;

        await db.insert(activityTable).values({
          companyId: company.id,
          type: upcoming ? "interview_scheduled" : "interview_completed",
          message: `${upcoming ? "Scheduled" : "Completed"} an interview with ${cand.firstName} ${cand.lastName} for ${job.title}`,
          actorId: interviewer.id,
          actorName: teammateName(interviewer),
        });
        totalActivity++;

        if (!upcoming) {
          await db.insert(feedbackTable).values({
            applicationId: application.id,
            authorId: interviewer.id,
            rating: 3 + (i % 3),
            recommendation:
              i % 3 === 0 ? "hire" : i % 3 === 1 ? "maybe" : "no_hire",
            comment:
              "Communicated clearly and demonstrated strong fundamentals. Would be a good addition to the team.",
          });
          totalFeedback++;
        }
      }

      // Candidates at Offer / Hired / Rejected get a status-change email on file.
      if (cand.email && (stage.name === "Offer" || isFinalStage)) {
        const subject =
          stage.name === "Hired"
            ? `Offer accepted - welcome to Acme Robotics, ${cand.firstName}!`
            : stage.name === "Rejected"
              ? `Update on your application for ${job.title}`
              : `Your offer for ${job.title} at Acme Robotics`;
        const body =
          stage.name === "Rejected"
            ? `Hi ${cand.firstName}, thank you for taking the time to interview for ${job.title}. After careful consideration we won't be moving forward, but we were impressed and encourage you to apply again in the future.`
            : `Hi ${cand.firstName}, we're excited to share next steps for the ${job.title} role. Please review the details and let us know if you have any questions.`;
        await db.insert(emailsTable).values({
          applicationId: application.id,
          subject,
          body,
          type: "status_change",
          status: "sent",
          toEmail: cand.email,
        });
        totalEmails++;

        const mover = recruiters[(jobIndex + i) % recruiters.length];
        await db.insert(activityTable).values({
          companyId: company.id,
          type: "stage_changed",
          message: `Moved ${cand.firstName} ${cand.lastName} to ${stage.name} for ${job.title}`,
          actorId: mover.id,
          actorName: teammateName(mover),
        });
        totalActivity++;
      }

      i++;
    }
    jobIndex++;
  }

  console.log("Demo data seeded:");
  console.log(`  company:      ${company.name} (id ${company.id}, PRO, shared)`);
  console.log(`  teammates:    ${TEAMMATES.length}`);
  console.log(`  jobs:         ${jobsSeed.length}`);
  console.log(`  candidates:   ${candidates.length}`);
  console.log(`  resumes:      ${resumesSeed.length}`);
  console.log(`  applications: ${totalApplications}`);
  console.log(`  notes:        ${totalNotes}`);
  console.log(`  interviews:   ${totalInterviews}`);
  console.log(`  feedback:     ${totalFeedback}`);
  console.log(`  emails:       ${totalEmails}`);
  console.log(`  activity:     ${totalActivity}`);
  console.log("\nEvery logged-in user can now open and fully edit this demo.");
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
