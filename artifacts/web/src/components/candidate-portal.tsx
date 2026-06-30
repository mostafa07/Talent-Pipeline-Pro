import { Switch, Route, Redirect, useLocation } from "wouter";
import { CandidateAuthProvider, useCandidateAuth } from "@/lib/candidate-context";
import { CandidateLayout } from "@/components/candidate-layout";
import CandidateLogin from "@/pages/portal/login";
import CandidateSignup from "@/pages/portal/signup";
import CandidateDashboard from "@/pages/portal/dashboard";
import CandidateApplicationDetail from "@/pages/portal/application-detail";
import CandidateJobs from "@/pages/portal/jobs";
import CandidateProfile from "@/pages/portal/profile";
import CandidateResume from "@/pages/portal/resume";
import NotFound from "@/pages/not-found";

function PortalRoutes() {
  const { isAuthenticated, isLoading } = useCandidateAuth();
  const [location] = useLocation();

  if (isLoading) return null;

  const isAuthPage = location === "/portal/login" || location === "/portal/signup";

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/portal/login" component={CandidateLogin} />
        <Route path="/portal/signup" component={CandidateSignup} />
        <Route>
          <Redirect to="/portal/login" />
        </Route>
      </Switch>
    );
  }

  if (isAuthPage) {
    return <Redirect to="/portal" />;
  }

  return (
    <CandidateLayout>
      <Switch>
        <Route path="/portal" component={CandidateDashboard} />
        <Route path="/portal/jobs" component={CandidateJobs} />
        <Route path="/portal/applications/:id" component={CandidateApplicationDetail} />
        <Route path="/portal/resume" component={CandidateResume} />
        <Route path="/portal/profile" component={CandidateProfile} />
        <Route component={NotFound} />
      </Switch>
    </CandidateLayout>
  );
}

export function CandidatePortal() {
  return (
    <CandidateAuthProvider>
      <PortalRoutes />
    </CandidateAuthProvider>
  );
}
