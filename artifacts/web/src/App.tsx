import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useAppContext } from "@/lib/context";
import { useAuth } from "@workspace/replit-auth-web";
import { AppLayout } from "@/components/layout";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Jobs from "@/pages/jobs";
import JobDetail from "@/pages/job-detail";
import Candidates from "@/pages/candidates";
import CandidateDetail from "@/pages/candidate-detail";
import ApplicationDetail from "@/pages/application-detail";
import Team from "@/pages/team";
import Settings from "@/pages/settings";
import CreateCompany from "@/pages/create-company";

const queryClient = new QueryClient();

function Landing() {
  const { login } = useAuth();
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/30 via-background to-background"></div>
      <div className="max-w-md text-center z-10">
        <div className="w-20 h-20 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center text-3xl font-bold mx-auto mb-8 shadow-xl shadow-primary/30 transform hover:scale-105 transition-transform">TF</div>
        <h1 className="text-5xl font-extrabold tracking-tight mb-4">TalentFlow</h1>
        <p className="text-xl text-muted-foreground mb-10 leading-relaxed">
          The professional applicant tracking system designed for speed, clarity, and delight.
        </p>
        <button 
          onClick={login}
          className="bg-primary text-primary-foreground px-10 py-4 rounded-lg font-semibold text-lg hover:opacity-90 transition-all shadow-lg hover:shadow-primary/25 active:scale-95"
        >
          Log in to continue
        </button>
      </div>
    </div>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const { companyId } = useAppContext();
  
  if (isLoading) return null;
  if (!isAuthenticated) return <Landing />;
  
  // Wait for company ID to load
  if (companyId === undefined) return null;
  
  // If we fetched companies and none exist, create one
  if (companyId === null) {
    return (
      <Switch>
        <Route path="/create-company" component={CreateCompany} />
        <Route>
          <CreateCompany />
        </Route>
      </Switch>
    );
  }

  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/jobs" component={Jobs} />
        <Route path="/jobs/:jobId" component={JobDetail} />
        <Route path="/candidates" component={Candidates} />
        <Route path="/candidates/:id" component={CandidateDetail} />
        <Route path="/applications/:id" component={ApplicationDetail} />
        <Route path="/team" component={Team} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </AppProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
