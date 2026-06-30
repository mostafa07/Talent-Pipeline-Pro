import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
      <RouteTransition location={location}>
        <Switch location={location}>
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
      </RouteTransition>
    </AppLayout>
  );
}

/**
 * Crossfades between routes. Keyed on the top-level route segment so navigating
 * within a section (e.g. /jobs -> /jobs/3) doesn't trigger a full fade, while
 * switching sections does. Honors reduced motion.
 */
function RouteTransition({
  location,
  children,
}: {
  location: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const segment = "/" + (location.split("/")[1] ?? "");
  if (reduce) return <>{children}</>;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={segment}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="h-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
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
