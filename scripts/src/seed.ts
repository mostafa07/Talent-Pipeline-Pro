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
  invitationsTable,
} from "@workspace/db";
import type { AiBreakdown } from "@workspace/db";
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

type StageDef = { name: string; color: string; isFinal: number };

type JobSeed = {
  title: string;
  department: string;
  location: string;
  employmentType: "full_time" | "part_time" | "contract" | "internship";
  status: "open" | "closed" | "draft";
  description: string;
  requirements: string;
  // A couple of jobs run a customized pipeline instead of the default six.
  customStages?: StageDef[];
};

// Customized pipelines so the demo shows non-default stage sets. Keep the
// final "Hired"/"Rejected" and an "Offer" stage so status/email logic works.
const DESIGN_STAGES: StageDef[] = [
  { name: "Applied", color: "#64748b", isFinal: 0 },
  { name: "Portfolio Review", color: "#0ea5e9", isFinal: 0 },
  { name: "Design Exercise", color: "#8b5cf6", isFinal: 0 },
  { name: "Team Interview", color: "#6366f1", isFinal: 0 },
  { name: "Offer", color: "#f59e0b", isFinal: 0 },
  { name: "Hired", color: "#10b981", isFinal: 1 },
  { name: "Rejected", color: "#ef4444", isFinal: 1 },
];

const SALES_STAGES: StageDef[] = [
  { name: "Applied", color: "#64748b", isFinal: 0 },
  { name: "Recruiter Screen", color: "#6366f1", isFinal: 0 },
  { name: "Hiring Manager", color: "#0ea5e9", isFinal: 0 },
  { name: "Panel", color: "#8b5cf6", isFinal: 0 },
  { name: "Offer", color: "#f59e0b", isFinal: 0 },
  { name: "Hired", color: "#10b981", isFinal: 1 },
  { name: "Rejected", color: "#ef4444", isFinal: 1 },
];

const jobsSeed: JobSeed[] = [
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
    customStages: DESIGN_STAGES,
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
    customStages: SALES_STAGES,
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
  {
    title: "QA Automation Engineer",
    department: "Engineering",
    location: "Remote (US)",
    employmentType: "full_time" as const,
    status: "open" as const,
    description:
      "Build automated test coverage for our fleet control and operator platforms.",
    requirements:
      "4+ years in test automation. Strong Playwright/Cypress and CI experience. Comfortable writing tooling in TypeScript or Python.",
  },
  {
    title: "Technical Program Manager",
    department: "Engineering",
    location: "Boston, MA",
    employmentType: "full_time" as const,
    status: "open" as const,
    description:
      "Coordinate cross-functional delivery for our robotics hardware and software teams.",
    requirements:
      "5+ years TPM experience in hardware or robotics. Strong stakeholder management and risk tracking.",
  },
  {
    title: "Field Operations Technician",
    department: "Operations",
    location: "Dallas, TX",
    employmentType: "full_time" as const,
    status: "draft" as const,
    description:
      "Deploy, calibrate, and service warehouse robots at customer sites.",
    requirements:
      "Hands-on mechanical/electrical troubleshooting. Willing to travel. Robotics or field-service background a plus.",
  },
];

type CandidateSeed = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  currentTitle?: string;
  currentCompany?: string;
  location?: string;
  linkedinUrl?: string;
  // Archived candidates are excluded from job pools; they populate the
  // archive/restore views. Their emails still collide if re-added.
  archived?: boolean;
};

const candidatesSeed: CandidateSeed[] = [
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
  {
    firstName: "Ryan",
    lastName: "Cooper",
    email: "ryan.cooper@example.com",
    phone: "+1 971 555 0121",
    currentTitle: "QA Automation Engineer",
    currentCompany: "Testworks",
    location: "Portland, OR",
    linkedinUrl: "https://linkedin.com/in/ryancooper",
  },
  {
    firstName: "Zoe",
    lastName: "Bennett",
    email: "zoe.bennett@example.com",
    phone: "+1 415 555 0139",
    currentTitle: "Technical Program Manager",
    currentCompany: "Nimbus Labs",
    location: "San Francisco, CA",
    linkedinUrl: "https://linkedin.com/in/zoebennett",
  },
  {
    firstName: "Amir",
    lastName: "Khan",
    email: "amir.khan@example.com",
    phone: "+1 408 555 0164",
    currentTitle: "Backend Engineer",
    currentCompany: "Corewave",
    location: "San Jose, CA",
  },
  {
    firstName: "Chloe",
    lastName: "Dubois",
    email: "chloe.dubois@example.com",
    currentTitle: "Senior Product Designer",
    currentCompany: "Atelier",
    location: "Montreal, QC",
    linkedinUrl: "https://linkedin.com/in/chloedubois",
  },
  {
    firstName: "Victor",
    lastName: "Nguyen",
    email: "victor.nguyen@example.com",
    phone: "+1 617 555 0118",
    currentTitle: "Robotics Software Engineer",
    currentCompany: "Kinetic Systems",
    location: "Cambridge, MA",
    linkedinUrl: "https://linkedin.com/in/victornguyen",
  },
  {
    firstName: "Isabella",
    lastName: "Conti",
    email: "isabella.conti@example.com",
    phone: "+1 312 555 0150",
    currentTitle: "Customer Success Manager",
    currentCompany: "Renew Cloud",
    location: "Chicago, IL",
  },
  {
    firstName: "Owen",
    lastName: "Foster",
    email: "owen.foster@example.com",
    currentTitle: "Site Reliability Engineer",
    currentCompany: "Gridline",
    location: "Denver, CO",
    linkedinUrl: "https://linkedin.com/in/owenfoster",
  },
  // Archived candidates (excluded from job pools). Their emails remain set so
  // the re-add flow (which collides on company + lower(email)) is exercisable.
  {
    firstName: "Ethan",
    lastName: "Wright",
    email: "ethan.wright@example.com",
    phone: "+1 206 555 0107",
    currentTitle: "Software Engineer",
    currentCompany: "Bytefield",
    location: "Seattle, WA",
    linkedinUrl: "https://linkedin.com/in/ethanwright",
    archived: true,
  },
  {
    firstName: "Farah",
    lastName: "Nasser",
    email: "farah.nasser@example.com",
    currentTitle: "Product Manager",
    currentCompany: "Loop",
    location: "Remote",
    archived: true,
  },
  {
    firstName: "Gabriel",
    lastName: "Silva",
    email: "gabriel.silva@example.com",
    phone: "+1 786 555 0195",
    currentTitle: "Data Engineer",
    currentCompany: "Streamline",
    location: "Miami, FL",
    linkedinUrl: "https://linkedin.com/in/gabrielsilva",
    archived: true,
  },
];

// Deterministic resumes (some candidates have versioned history). Most carry
// parsed fields so the resume/parsing views render real details, not empties.
type ResumeSeed = {
  candidateIndex: number;
  fileName: string;
  version?: number;
  content: string;
  parsedSkills?: string[];
  parsedYearsExperience?: number;
  parsedTitles?: string[];
  parsedEducation?: string[];
};

const resumesSeed: ResumeSeed[] = [
  {
    candidateIndex: 0,
    fileName: "maya_patel_resume_v1.pdf",
    version: 1,
    content:
      "Staff Software Engineer with 7 years building distributed backend systems in TypeScript and Go at Nimbus Labs.",
    parsedSkills: ["TypeScript", "Go", "PostgreSQL", "Distributed Systems"],
    parsedYearsExperience: 7,
    parsedTitles: ["Staff Software Engineer", "Senior Software Engineer"],
    parsedEducation: ["B.S. Computer Science, UC Berkeley"],
  },
  {
    candidateIndex: 0,
    fileName: "maya_patel_resume_v2.pdf",
    version: 2,
    content:
      "Staff Software Engineer with 8 years building distributed backend systems in TypeScript and Go. Led migration to event-driven architecture at Nimbus Labs. Expert in PostgreSQL, Kafka, and AWS.",
    parsedSkills: [
      "TypeScript",
      "Go",
      "PostgreSQL",
      "Kafka",
      "AWS",
      "Event-Driven Architecture",
    ],
    parsedYearsExperience: 8,
    parsedTitles: ["Staff Software Engineer", "Senior Software Engineer"],
    parsedEducation: ["B.S. Computer Science, UC Berkeley"],
  },
  {
    candidateIndex: 1,
    fileName: "diego_fernandez_resume.pdf",
    content:
      "Backend engineer, 4 years Node.js and PostgreSQL. Built REST and gRPC services at Orbit Systems. Interested in robotics and real-time systems.",
    parsedSkills: ["Node.js", "PostgreSQL", "gRPC", "REST APIs"],
    parsedYearsExperience: 4,
    parsedTitles: ["Backend Engineer"],
    parsedEducation: ["B.S. Software Engineering, UT Austin"],
  },
  {
    candidateIndex: 2,
    fileName: "sarah_kim_portfolio_v1.pdf",
    version: 1,
    content:
      "Product Designer with 5 years designing operator tools. Figma and design systems at Bright UX.",
    parsedSkills: ["Figma", "Design Systems", "User Research"],
    parsedYearsExperience: 5,
    parsedTitles: ["Product Designer"],
    parsedEducation: ["B.F.A. Interaction Design, RISD"],
  },
  {
    candidateIndex: 2,
    fileName: "sarah_kim_portfolio_v2.pdf",
    version: 2,
    content:
      "Senior Product Designer with 6 years designing data-dense operator tools. Led design system work at Bright UX.",
    parsedSkills: [
      "Figma",
      "Design Systems",
      "User Research",
      "Prototyping",
      "Data Visualization",
    ],
    parsedYearsExperience: 6,
    parsedTitles: ["Senior Product Designer", "Product Designer"],
    parsedEducation: ["B.F.A. Interaction Design, RISD"],
  },
  {
    candidateIndex: 6,
    fileName: "priya_sharma_resume.pdf",
    content:
      "Frontend Engineer, 3 years React/TypeScript. Built real-time dashboards and charting at Lumen Apps.",
    parsedSkills: ["React", "TypeScript", "CSS", "D3.js"],
    parsedYearsExperience: 3,
    parsedTitles: ["Frontend Engineer"],
    parsedEducation: ["B.S. Computer Science, Georgia Tech"],
  },
  {
    candidateIndex: 9,
    fileName: "kenji_tanaka_resume_v1.pdf",
    version: 1,
    content:
      "ML Engineer with perception experience at Visionary AI. Python and PyTorch.",
    parsedSkills: ["Python", "PyTorch", "Computer Vision"],
    parsedYearsExperience: 5,
    parsedTitles: ["Machine Learning Engineer"],
    parsedEducation: ["M.S. Computer Science, Stanford"],
  },
  {
    candidateIndex: 9,
    fileName: "kenji_tanaka_resume_v2.pdf",
    version: 2,
    content:
      "ML Engineer with perception and computer-vision experience at Visionary AI. Python, PyTorch, and production data pipelines. Shipped object-detection models to edge devices.",
    parsedSkills: [
      "Python",
      "PyTorch",
      "Computer Vision",
      "Data Pipelines",
      "Edge Deployment",
    ],
    parsedYearsExperience: 6,
    parsedTitles: ["Machine Learning Engineer"],
    parsedEducation: ["M.S. Computer Science, Stanford"],
  },
  {
    candidateIndex: 11,
    fileName: "noah_williams_resume.pdf",
    content:
      "Robotics Engineer, 5 years motion planning and ROS at MoveLab. C++ and Python. Built pick-and-place pipelines.",
    parsedSkills: ["C++", "Python", "ROS", "Motion Planning"],
    parsedYearsExperience: 5,
    parsedTitles: ["Robotics Engineer"],
    parsedEducation: ["M.S. Robotics, Carnegie Mellon"],
  },
  {
    candidateIndex: 13,
    fileName: "daniel_cohen_resume.pdf",
    content:
      "DevOps Engineer, 6 years Kubernetes, Terraform, and observability at Stackline. Strong on CI/CD and security.",
    parsedSkills: ["Kubernetes", "Terraform", "CI/CD", "Observability"],
    parsedYearsExperience: 6,
    parsedTitles: ["DevOps Engineer", "Site Reliability Engineer"],
    parsedEducation: ["B.S. Computer Engineering, BU"],
  },
  {
    candidateIndex: 17,
    fileName: "lucas_martin_resume.pdf",
    content:
      "ML Engineer at DeepFrame. PyTorch, model deployment, and data pipelines.",
    parsedSkills: ["PyTorch", "Python", "Model Deployment"],
    parsedYearsExperience: 4,
    parsedTitles: ["Machine Learning Engineer"],
    parsedEducation: ["M.S. Data Science, NYU"],
  },
  {
    candidateIndex: 19,
    fileName: "zoe_bennett_resume_v1.pdf",
    version: 1,
    content:
      "Technical Program Manager with 6 years coordinating hardware and software delivery at Nimbus Labs.",
    parsedSkills: ["Program Management", "Risk Tracking", "Roadmapping"],
    parsedYearsExperience: 6,
    parsedTitles: ["Technical Program Manager"],
    parsedEducation: ["B.S. Industrial Engineering, Purdue"],
  },
  {
    candidateIndex: 19,
    fileName: "zoe_bennett_resume_v2.pdf",
    version: 2,
    content:
      "Senior Technical Program Manager, 7 years across robotics hardware and platform software. Led cross-functional launches at Nimbus Labs.",
    parsedSkills: [
      "Program Management",
      "Risk Tracking",
      "Roadmapping",
      "Stakeholder Management",
    ],
    parsedYearsExperience: 7,
    parsedTitles: ["Senior Technical Program Manager", "Technical Program Manager"],
    parsedEducation: ["B.S. Industrial Engineering, Purdue"],
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

// Stable public placeholder avatars so candidate avatar UI renders real images.
function candidateAvatar(index: number): string {
  return `https://i.pravatar.cc/300?img=${(index % 70) + 1}`;
}

// Pending invitations so the invite/join views have content. Emails are not
// members yet and stay in the de-personalized .example.com style.
const invitationsSeed = [
  { email: "taylor.brooks@acme-robotics.example.com", role: "recruiter" as const },
  { email: "morgan.reed@acme-robotics.example.com", role: "interviewer" as const },
  { email: "casey.jordan@acme-robotics.example.com", role: "admin" as const },
  { email: "riley.foster@acme-robotics.example.com", role: "recruiter" as const },
];

const STRENGTHS_POOL = [
  "Strong technical fundamentals",
  "Clear, concise communicator",
  "Directly relevant domain experience",
  "Demonstrated ownership and drive",
  "Collaborative and pragmatic",
  "Track record of shipping to production",
];

const GAPS_POOL = [
  "Limited exposure to real-time systems",
  "No direct robotics background",
  "Would ramp on our cloud stack",
  "Leadership experience is still developing",
  "Less experience at our scale",
];

// Build a full AI breakdown so the analysis UI renders every section.
function buildBreakdown(aiScore: number, seed: number): AiBreakdown {
  const clamp = (n: number) => Math.max(40, Math.min(99, n));
  const skillsMatch = clamp(aiScore + ((seed % 3) - 1) * 4);
  const experienceMatch = clamp(aiScore - ((seed % 4) - 1) * 3);
  const strengths = [
    STRENGTHS_POOL[seed % STRENGTHS_POOL.length],
    STRENGTHS_POOL[(seed + 2) % STRENGTHS_POOL.length],
  ];
  const gaps = [GAPS_POOL[seed % GAPS_POOL.length]];
  if (seed % 2 === 0) gaps.push(GAPS_POOL[(seed + 3) % GAPS_POOL.length]);
  const recommendation =
    aiScore >= 80
      ? "Strong hire - advance to the next round."
      : aiScore >= 68
        ? "Promising - worth a closer look."
        : "Borderline - proceed with caution.";
  return { skillsMatch, experienceMatch, strengths, gaps, recommendation };
}

function screeningFor(aiScore: number): "recommended" | "review" | "unlikely" {
  return aiScore >= 80 ? "recommended" : aiScore >= 66 ? "review" : "unlikely";
}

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
      logoUrl:
        "https://ui-avatars.com/api/?name=Acme+Robotics&size=256&background=4f46e5&color=ffffff&bold=true&format=png",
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

  // Pending invitations so the invite/join views have content.
  await db.insert(invitationsTable).values(
    invitationsSeed.map((inv) => ({
      companyId: company.id,
      email: inv.email,
      role: inv.role,
    })),
  );

  const recruiters = TEAMMATES.filter(
    (t) => t.role === "admin" || t.role === "recruiter",
  );
  const interviewers = TEAMMATES.filter((t) => t.role === "interviewer");

  const candidates = await db
    .insert(candidatesTable)
    .values(
      candidatesSeed.map((c, idx) => {
        const { archived, ...fields } = c;
        return {
          ...fields,
          companyId: company.id,
          avatarUrl: candidateAvatar(idx),
          archivedAt: archived
            ? new Date(Date.now() - (7 + (idx % 20)) * DAY_MS)
            : null,
        };
      }),
    )
    .returning();

  // Only non-archived candidates populate the job pipelines.
  const activeCandidates = candidates.filter(
    (_, idx) => !candidatesSeed[idx].archived,
  );
  const archivedCount = candidatesSeed.filter((c) => c.archived).length;

  await db.insert(resumesTable).values(
    resumesSeed.map((r) => ({
      candidateId: candidates[r.candidateIndex].id,
      fileName: r.fileName,
      version: r.version ?? 1,
      content: r.content,
      parsedSkills: r.parsedSkills ?? null,
      parsedYearsExperience: r.parsedYearsExperience ?? null,
      parsedTitles: r.parsedTitles ?? null,
      parsedEducation: r.parsedEducation ?? null,
      parsedAt: r.parsedSkills ? new Date(Date.now() - 3 * DAY_MS) : null,
    })),
  );
  const parsedResumeCount = resumesSeed.filter((r) => r.parsedSkills).length;

  let totalApplications = 0;
  let totalInterviews = 0;
  let totalFeedback = 0;
  let totalNotes = 0;
  let totalEmails = 0;
  let totalActivity = 0;
  let totalManualEmails = 0;
  let totalStatusEmails = 0;
  let totalFailedEmails = 0;
  let totalBreakdowns = 0;
  let totalScreeningFlags = 0;
  let totalWithdrawn = 0;
  let customPipelines = 0;

  const sources = ["linkedin", "referral", "portal", "agency", "other"] as const;
  const interviewTypes = ["phone", "video", "onsite", "technical"] as const;
  const day = DAY_MS;

  let jobIndex = 0;
  for (const jobSeed of jobsSeed) {
    const { customStages, ...jobFields } = jobSeed;
    const [job] = await db
      .insert(jobsTable)
      .values({ ...jobFields, companyId: company.id })
      .returning();

    const stageDefs = customStages ?? DEFAULT_STAGES;
    if (customStages) customPipelines++;

    const stages = await db
      .insert(stagesTable)
      .values(
        stageDefs.map((s, idx) => ({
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
    // Kanban board is populated across all columns (a couple stages doubled).
    const poolSize = stages.length + 2;
    const pool_ = Array.from(
      { length: poolSize },
      (_, k) =>
        activeCandidates[(jobIndex * 3 + k) % activeCandidates.length],
    );

    // Track a distinct within-stage position so Kanban cards have a real order.
    const stagePosition = new Map<number, number>();

    let i = 0;
    for (const cand of pool_) {
      const stage = stages[i % stages.length];
      const isFinalStage = stage.isFinal === 1;
      // Sprinkle a few withdrawn applications across non-final stages, plus one
      // guaranteed withdrawn on the first job.
      const isWithdrawn =
        !isFinalStage &&
        ((jobIndex === 0 && i === 2) || (jobIndex + i * 3) % 17 === 5);
      const status: "active" | "hired" | "rejected" | "withdrawn" = isFinalStage
        ? stage.name === "Hired"
          ? "hired"
          : "rejected"
        : isWithdrawn
          ? "withdrawn"
          : "active";
      if (status === "withdrawn") totalWithdrawn++;
      const recruiter = recruiters[(jobIndex + i) % recruiters.length];

      const position = stagePosition.get(stage.id) ?? 0;
      stagePosition.set(stage.id, position + 1);

      const aiScore = 62 + ((i * 9 + jobIndex * 5) % 35);
      // Give ~2/3 of applications a full breakdown + screening flag; the rest
      // show only score + summary so both states are demonstrable.
      const hasBreakdown = i % 3 !== 2;

      const [application] = await db
        .insert(applicationsTable)
        .values({
          jobId: job.id,
          candidateId: cand.id,
          stageId: stage.id,
          source: sources[(jobIndex + i) % sources.length],
          status,
          position,
          rating: 2 + ((i + jobIndex) % 4),
          aiScore,
          aiSummary: `${cand.firstName} brings relevant experience for the ${job.title} role. Strong technical background; recommend advancing through the pipeline.`,
          aiBreakdown: hasBreakdown ? buildBreakdown(aiScore, i) : null,
          screeningFlag: hasBreakdown ? screeningFor(aiScore) : null,
        })
        .returning();
      totalApplications++;
      if (hasBreakdown) {
        totalBreakdowns++;
        totalScreeningFlags++;
      }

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
        totalStatusEmails++;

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

      // Some mid-pipeline candidates get a manual outreach email, so the email
      // history shows both manual and status-change types. Exactly one send is
      // recorded as failed (with a reason) to demonstrate the failed state.
      if (
        cand.email &&
        !isFinalStage &&
        stage.name !== "Offer" &&
        stage.name !== "Applied" &&
        i % 2 === 1
      ) {
        const failed = totalFailedEmails === 0 && jobIndex === 0;
        await db.insert(emailsTable).values({
          applicationId: application.id,
          subject: `Next steps for the ${job.title} role`,
          body: `Hi ${cand.firstName}, thanks for your interest in the ${job.title} role at Acme Robotics. I'd love to set up a quick call to walk through the process. Are you available this week?`,
          type: "manual",
          status: failed ? "failed" : "sent",
          toEmail: cand.email,
          error: failed
            ? "Gmail integration is not connected; message was not delivered."
            : null,
        });
        totalEmails++;
        totalManualEmails++;
        if (failed) totalFailedEmails++;
      }

      i++;
    }
    jobIndex++;
  }

  console.log("Demo data seeded:");
  console.log(`  company:      ${company.name} (id ${company.id}, PRO, shared, logo)`);
  console.log(`  teammates:    ${TEAMMATES.length}`);
  console.log(`  invitations:  ${invitationsSeed.length} (pending)`);
  console.log(`  jobs:         ${jobsSeed.length} (${customPipelines} custom pipelines)`);
  console.log(`  candidates:   ${candidates.length} (${archivedCount} archived, ${candidates.length} avatars)`);
  console.log(`  resumes:      ${resumesSeed.length} (${parsedResumeCount} parsed)`);
  console.log(`  applications: ${totalApplications} (${totalWithdrawn} withdrawn)`);
  console.log(`  ai breakdowns:${totalBreakdowns}`);
  console.log(`  screening:    ${totalScreeningFlags} flagged`);
  console.log(`  notes:        ${totalNotes}`);
  console.log(`  interviews:   ${totalInterviews}`);
  console.log(`  feedback:     ${totalFeedback}`);
  console.log(
    `  emails:       ${totalEmails} (${totalStatusEmails} status-change, ${totalManualEmails} manual, ${totalFailedEmails} failed)`,
  );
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
