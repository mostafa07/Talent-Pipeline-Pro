import { Link } from "wouter";
import {
  useListCandidateApplications,
  getListCandidateApplicationsQueryKey,
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { PageHeader } from "@/components/page-header";
import { PageTransition, StaggerContainer, MotionItem } from "@/lib/motion";
import { StatusBadge, applicationStatusTone } from "@/lib/status";
import { Briefcase, ArrowRight, Building2 } from "lucide-react";

export default function CandidateDashboard() {
  const { data: applications, isLoading } = useListCandidateApplications({
    query: { queryKey: getListCandidateApplicationsQueryKey() },
  });

  return (
    <PageTransition className="p-8 max-w-4xl mx-auto space-y-8">
      <PageHeader
        className="mb-0"
        title="My Applications"
        description="Track the status of every role you've applied to."
      />

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : !applications || applications.length === 0 ? (
        <Empty className="py-16 bg-muted/30 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Briefcase className="w-6 h-6" />
            </EmptyMedia>
            <EmptyTitle>No applications yet</EmptyTitle>
            <EmptyDescription>
              Browse open roles and submit your first application.
            </EmptyDescription>
          </EmptyHeader>
          <Link href="/portal/jobs">
            <Button className="gap-1.5">
              Browse jobs
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Empty>
      ) : (
        <StaggerContainer className="space-y-3">
          {applications.map((app) => (
            <MotionItem key={app.id}>
              <Link href={`/portal/applications/${app.id}`}>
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
                      <StatusBadge tone={applicationStatusTone(app.status)}>
                        {app.status}
                      </StatusBadge>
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
            </MotionItem>
          ))}
        </StaggerContainer>
      )}
    </PageTransition>
  );
}
