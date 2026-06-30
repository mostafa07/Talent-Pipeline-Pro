import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useAppContext } from "@/lib/context";
import { useAuth } from "@workspace/replit-auth-web";
import { AppLayout } from "@/components/layout";
import { CandidatePortal } from "@/components/candidate-portal";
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
import Landing from "@/pages/landing";

const queryClient = new QueryClient();

function Router() {
  const [location] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();
  const { companyId } = useAppContext();

  if (location.startsWith("/portal")) return <CandidatePortal />;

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
