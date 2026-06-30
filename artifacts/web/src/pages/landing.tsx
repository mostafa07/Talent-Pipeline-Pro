import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Sparkles,
  KanbanSquare,
  Mail,
  ShieldCheck,
  MessageSquare,
  ArrowRight,
  Check,
  Quote,
  PlayCircle,
} from "lucide-react";

const JOIN_DEMO_KEY = "talentflow_join_demo";

function Logo() {
  return (
    <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
      <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-sm">
        TF
      </div>
      <span>TalentFlow</span>
    </div>
  );
}

const features = [
  {
    icon: Briefcase,
    title: "Job posts with custom pipelines",
    body: "Spin up roles with tailored hiring stages, then track every applicant through a stage-by-stage pipeline built for your team.",
  },
  {
    icon: KanbanSquare,
    title: "Drag-and-drop Kanban board",
    body: "Move candidates across stages with a fast, intuitive board. The pipeline stays in sync for everyone, in real time.",
  },
  {
    icon: Sparkles,
    title: "AI candidate analysis",
    body: "Score candidates against job requirements automatically, so recruiters can focus their attention where it matters most.",
  },
  {
    icon: MessageSquare,
    title: "Notes, interviews & feedback",
    body: "Capture structured notes, schedule interviews, and collect role-based feedback on every candidate in one shared place.",
  },
  {
    icon: Mail,
    title: "Status-change emails",
    body: "Keep candidates informed with emails that fire automatically as they progress through your hiring pipeline.",
  },
  {
    icon: ShieldCheck,
    title: "Multi-tenant workspaces",
    body: "Separate company workspaces with admin, recruiter, and interviewer roles keep each team's data isolated and secure.",
  },
];

const testimonials = [
  {
    quote:
      "TalentFlow replaced three different tools for us. Our recruiters finally have one place to move candidates, leave feedback, and keep everyone aligned.",
    name: "Maya Chen",
    role: "Head of Talent",
    company: "Northwind Labs",
    initials: "MC",
  },
  {
    quote:
      "The AI candidate analysis is a genuine time-saver. We spend our hours on the strongest applicants instead of digging through resumes.",
    name: "David Okafor",
    role: "Senior Recruiter",
    company: "Brightpath Health",
    initials: "DO",
  },
  {
    quote:
      "Setting up custom pipelines per role took minutes, and the Kanban board keeps our whole hiring team on the same page. Time to hire dropped noticeably.",
    name: "Sofia Reyes",
    role: "People Operations Lead",
    company: "Lumen Systems",
    initials: "SR",
  },
];

const steps = [
  {
    title: "Create your workspace",
    body: "Set up a company workspace and invite your recruiting team with the right roles.",
  },
  {
    title: "Post jobs & build pipelines",
    body: "Publish roles and define the hiring stages that match how your team actually works.",
  },
  {
    title: "Move candidates to hire",
    body: "Review applicants, collaborate on feedback, and advance the best people to an offer.",
  },
];

const plans = [
  {
    name: "Starter",
    price: "$0",
    cadence: "/ month",
    description: "For small teams getting their first roles off the ground.",
    features: ["1 workspace", "Up to 3 active jobs", "Kanban pipeline", "Candidate notes"],
    cta: "Get started",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "$49",
    cadence: "/ month",
    description: "For growing teams hiring across multiple roles at once.",
    features: [
      "Unlimited jobs",
      "AI candidate analysis",
      "Interviews & role-based feedback",
      "Status-change emails",
    ],
    cta: "Get started",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    cadence: "",
    description: "For organizations with advanced security and scale needs.",
    features: ["Unlimited workspaces", "Advanced roles & permissions", "Priority support", "Onboarding help"],
    cta: "Get started",
    highlighted: false,
  },
];

export default function Landing() {
  const { login } = useAuth();

  const joinDemo = () => {
    localStorage.setItem(JOIN_DEMO_KEY, "1");
    login();
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo />
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Customers</a>
            <a href="#about" className="hover:text-foreground transition-colors">About</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <a href={`${import.meta.env.BASE_URL}portal`}>
              <Button variant="ghost">For candidates</Button>
            </a>
            <Button variant="ghost" onClick={login}>Log in</Button>
            <Button onClick={login} className="gap-1.5">
              Get started
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 z-0 opacity-20 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/40 via-background to-background" />
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-24 sm:py-32 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-4 py-1.5 text-sm text-muted-foreground mb-8">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Applicant tracking, reimagined with AI
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-3xl mx-auto leading-[1.05]">
              Hire better, faster, together
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              TalentFlow is the modern applicant tracking system for recruiting teams. Manage job posts,
              candidates, and your entire hiring pipeline in one shared workspace built for speed and clarity.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button size="lg" onClick={login} className="gap-1.5 w-full sm:w-auto">
                Get started
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={joinDemo} className="gap-1.5 w-full sm:w-auto">
                <PlayCircle className="w-4 h-4" />
                Explore the live demo
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              No credit card required. Jump into a fully populated demo workspace in one click.
            </p>
          </div>
        </section>

        {/* Social proof / stats */}
        <section className="border-y bg-muted/20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            {[
              { stat: "10k+", label: "candidates managed" },
              { stat: "3x", label: "faster time to hire" },
              { stat: "500+", label: "recruiting teams" },
            ].map((item) => (
              <div key={item.label}>
                <div className="text-3xl sm:text-4xl font-extrabold text-primary">{item.stat}</div>
                <div className="mt-1 text-sm text-muted-foreground">{item.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Everything your team needs to hire</h2>
            <p className="mt-4 text-muted-foreground text-lg">
              From the first application to the final offer, TalentFlow keeps your whole hiring process
              organized and moving forward.
            </p>
          </div>
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <Card key={feature.title} className="p-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                  <feature.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-lg">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{feature.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Loved by recruiting teams</h2>
              <p className="mt-4 text-muted-foreground text-lg">
                See why talent leaders choose TalentFlow to run their hiring.
              </p>
            </div>
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((testimonial) => (
                <Card key={testimonial.name} className="p-6 flex flex-col h-full">
                  <Quote className="w-8 h-8 text-primary/30" />
                  <p className="mt-4 text-sm leading-relaxed flex-1">{testimonial.quote}</p>
                  <div className="mt-6 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold shrink-0">
                      {testimonial.initials}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{testimonial.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {testimonial.role}, {testimonial.company}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="border-y bg-muted/20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Built for recruiting teams that move fast</h2>
              <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
                We built TalentFlow because hiring deserves better than spreadsheets and scattered inboxes.
                Every workspace gives your team a single source of truth, with the structure to stay
                organized and the flexibility to work the way you do.
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  "Separate, secure workspaces per company",
                  "Roles for admins, recruiters, and interviewers",
                  "AI that surfaces your strongest candidates",
                  "Collaborative notes, interviews, and feedback",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Card className="p-8">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: LayoutDashboard, label: "Dashboard" },
                  { icon: Briefcase, label: "Jobs" },
                  { icon: Users, label: "Candidates" },
                  { icon: KanbanSquare, label: "Pipeline" },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border bg-background p-5 flex flex-col gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">How it works</h2>
            <p className="mt-4 text-muted-foreground text-lg">Get from open role to great hire in three simple steps.</p>
          </div>
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <div key={step.title} className="relative">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold mb-4">
                  {index + 1}
                </div>
                <h3 className="font-semibold text-lg">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-y bg-muted/20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Simple, transparent pricing</h2>
              <p className="mt-4 text-muted-foreground text-lg">Start free and upgrade as your team grows.</p>
            </div>
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {plans.map((plan) => (
                <Card
                  key={plan.name}
                  className={`p-8 flex flex-col h-full ${plan.highlighted ? "border-primary ring-1 ring-primary shadow-lg" : ""}`}
                >
                  {plan.highlighted && (
                    <span className="self-start rounded-full bg-primary/10 text-primary text-xs font-semibold px-3 py-1 mb-4">
                      Most popular
                    </span>
                  )}
                  <h3 className="font-semibold text-lg">{plan.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold">{plan.price}</span>
                    {plan.cadence && <span className="text-muted-foreground text-sm">{plan.cadence}</span>}
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{plan.description}</p>
                  <ul className="mt-6 space-y-3 flex-1">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3 text-sm">
                        <span className="mt-0.5 w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    onClick={login}
                    variant={plan.highlighted ? "default" : "outline"}
                    className="mt-8 w-full"
                  >
                    {plan.cta}
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28">
          <Card className="relative overflow-hidden p-10 sm:p-16 text-center">
            <div className="absolute inset-0 z-0 opacity-20 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/40 via-card to-card" />
            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Ready to streamline your hiring?</h2>
              <p className="mt-4 text-muted-foreground text-lg max-w-xl mx-auto">
                Join recruiting teams using TalentFlow to find and hire great people, faster.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Button size="lg" onClick={login} className="gap-1.5 w-full sm:w-auto">
                  Get started
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="outline" onClick={joinDemo} className="gap-1.5 w-full sm:w-auto">
                  <PlayCircle className="w-4 h-4" />
                  Explore the live demo
                </Button>
              </div>
            </div>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <Logo />
          <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Customers</a>
            <a href="#about" className="hover:text-foreground transition-colors">About</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <button onClick={login} className="hover:text-foreground transition-colors">Log in</button>
          </nav>
          <p className="text-sm text-muted-foreground">© 2026 TalentFlow. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
