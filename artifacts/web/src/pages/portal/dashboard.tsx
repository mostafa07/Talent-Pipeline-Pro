import { Link } from "wouter";
import {
  useListCandidateApplications,
  getListCandidateApplicationsQueryKey,
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTransition } from "@/lib/motion";
import { Briefcase, ArrowRight, Building2 } from "lucide-react";

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "withdrawn") return "destructive";
  if (status === "active") return "default";
  return "secondary";
}

export default function CandidateDashboard() {
  const { data: applications, isLoading } = useListCandidateApplications({
    query: { queryKey: getListCandidateApplicationsQueryKey() },
  });

  return (
    <PageTransition className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Applications</h1>
        <p className="text-muted-foreground mt-1">
          Track the status of every role you've applied to.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : !applications || applications.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold">No applications yet</h2>
          <p className="text-muted-foreground mt-1 mb-6">
            Browse open roles and submit your first application.
          </p>
          <Link href="/portal/jobs">
            <Button className="gap-1.5">
              Browse jobs
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <Link key={app.id} href={`/portal/applications/${app.id}`}>
              <Card className="p-5 hover:border-primary/50 transition-colors cursor-pointer">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{app.jobTitle || "Role"}</h3>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1">
                      <Building2 className="w-3.5 h-3.5" />
                      <span className="truncate">{app.companyName}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Badge variant={statusVariant(app.status)} className="capitalize">
                      {app.status}
                    </Badge>
                    {app.stageName && (
                      <span className="text-xs text-muted-foreground">{app.stageName}</span>
                    )}
                  </div>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">
                  Applied {new Date(app.appliedAt).toLocaleDateString()}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
