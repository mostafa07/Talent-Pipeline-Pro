import React from "react";
import { useParams } from "wouter";
import { 
  useGetJob, 
  getGetJobQueryKey,
  useListStages,
  getListStagesQueryKey,
  useListJobApplications,
  getListJobApplicationsQueryKey,
  useUpdateApplication
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { KanbanBoard } from "@/components/kanban-board";
import { MapPin, Briefcase } from "lucide-react";
import { format } from "date-fns";

export default function JobDetail() {
  const { jobId: jobIdStr } = useParams();
  const jobId = parseInt(jobIdStr!, 10);
  const queryClient = useQueryClient();

  const { data: job, isLoading: isJobLoading } = useGetJob(
    jobId,
    { query: { enabled: !!jobId, queryKey: getGetJobQueryKey(jobId) } }
  );

  const { data: stages = [], isLoading: isStagesLoading } = useListStages(
    jobId,
    { query: { enabled: !!jobId, queryKey: getListStagesQueryKey(jobId) } }
  );

  const { data: applications = [], isLoading: isAppsLoading } = useListJobApplications(
    jobId,
    { query: { enabled: !!jobId, queryKey: getListJobApplicationsQueryKey(jobId) } }
  );

  const updateApplication = useUpdateApplication();

  const handleMoveApplication = (applicationId: number, stageId: number) => {
    // Optimistic update
    queryClient.setQueryData(getListJobApplicationsQueryKey(jobId), (old: any) => {
      if (!old) return old;
      return old.map((app: any) => app.id === applicationId ? { ...app, stageId } : app);
    });

    updateApplication.mutate({
      applicationId,
      data: { stageId }
    }, {
      onError: () => {
        // Revert on error
        queryClient.invalidateQueries({ queryKey: getListJobApplicationsQueryKey(jobId) });
      }
    });
  };

  if (isJobLoading || isStagesLoading) {
    return (
      <div className="p-8 h-full flex flex-col">
        <div className="animate-pulse h-8 w-64 bg-muted rounded mb-4"></div>
        <div className="animate-pulse h-4 w-96 bg-muted rounded mb-8"></div>
        <div className="flex-1 flex gap-4">
          {[1,2,3,4].map(i => <div key={i} className="w-[300px] bg-muted/50 rounded-lg animate-pulse"></div>)}
        </div>
      </div>
    );
  }

  if (!job) return <div className="p-8">Job not found</div>;

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-start justify-between mb-8 flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">{job.title}</h1>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            {job.department && (
              <div className="flex items-center gap-1">
                <Briefcase className="w-4 h-4" />
                {job.department}
              </div>
            )}
            {job.location && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {job.location}
              </div>
            )}
            <div>{job.employmentType?.replace('_', ' ')}</div>
            <div className="text-xs bg-muted px-2 py-0.5 rounded text-foreground capitalize">{job.status}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted">Edit Job</button>
          <button className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90">Add Candidate</button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        {isAppsLoading ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">Loading applications...</div>
        ) : (
          <KanbanBoard 
            stages={stages} 
            applications={applications} 
            onMoveApplication={handleMoveApplication} 
          />
        )}
      </div>
    </div>
  );
}
