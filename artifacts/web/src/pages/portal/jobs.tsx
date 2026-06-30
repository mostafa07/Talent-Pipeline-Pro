import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListCandidateJobs,
  getListCandidateJobsQueryKey,
  useApplyToJob,
  getListCandidateApplicationsQueryKey,
  type CandidatePortalJob,
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";
import { Search, Building2, MapPin, Check } from "lucide-react";

export default function CandidateJobs() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const params = search.trim() ? { search: search.trim() } : undefined;
  const { data: jobs, isLoading } = useListCandidateJobs(params, {
    query: { queryKey: getListCandidateJobsQueryKey(params) },
  });

  const apply = useApplyToJob();

  const handleApply = (job: CandidatePortalJob) => {
    apply.mutate(
      { data: { jobId: job.id } },
      {
        onSuccess: () => {
          toast({ title: `Applied to ${job.title}.` });
          queryClient.invalidateQueries({ queryKey: getListCandidateJobsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListCandidateApplicationsQueryKey() });
          navigate("/portal");
        },
        onError: (err) => {
          const status = (err as { status?: number })?.status;
          toast({
            title:
              status === 409
                ? "You have already applied to this job."
                : "Failed to apply. Please try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <PageTransition className="p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Browse Jobs</h1>
        <p className="text-muted-foreground mt-1">Discover open roles and apply in one click.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search roles, departments, locations..."
          className="w-full pl-9 pr-3 py-2 border rounded-md bg-background"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : !jobs || jobs.length === 0 ? (
        <Card className="p-12 text-center">
          <h2 className="text-lg font-semibold">No open roles found</h2>
          <p className="text-muted-foreground mt-1">Check back later or adjust your search.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card key={job.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-semibold">{job.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      {job.companyName}
                    </span>
                    {job.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {job.location}
                      </span>
                    )}
                    {job.department && <Badge variant="secondary">{job.department}</Badge>}
                  </div>
                  {job.description && (
                    <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
                      {job.description}
                    </p>
                  )}
                </div>
                <div className="shrink-0">
                  {job.hasApplied ? (
                    <Button variant="outline" disabled className="gap-1.5">
                      <Check className="w-4 h-4" /> Applied
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleApply(job)}
                      disabled={apply.isPending}
                    >
                      Apply
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
