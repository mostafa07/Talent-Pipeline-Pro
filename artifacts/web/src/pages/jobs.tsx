import React from "react";
import { useListJobs, getListJobsQueryKey } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { MapPin, Briefcase as BriefcaseIcon, Users } from "lucide-react";
import { Link } from "wouter";

export default function Jobs() {
  const { companyId } = useAppContext();
  
  const { data: jobs, isLoading } = useListJobs(
    { companyId: companyId! },
    { query: { enabled: !!companyId, queryKey: getListJobsQueryKey({ companyId: companyId! }) } }
  );

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm">
          Create Job
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-lg"></div>)}
        </div>
      ) : jobs?.length ? (
        <div className="grid gap-4">
          {jobs.map(job => (
            <Link key={job.id} href={`/jobs/${job.id}`} className="block group">
              <Card className="p-6 transition-all hover:border-primary/50 hover:shadow-md cursor-pointer">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">{job.title}</h2>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      {job.department && (
                        <div className="flex items-center gap-1">
                          <BriefcaseIcon className="w-4 h-4" />
                          {job.department}
                        </div>
                      )}
                      {job.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {job.location}
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {job.candidateCount || 0} candidates
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                      ${job.status === 'open' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 
                        job.status === 'draft' ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' : 
                        'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}
                    `}>
                      {job.status}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Created {format(new Date(job.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-muted/30 rounded-lg border border-dashed">
          <BriefcaseIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
          <h3 className="text-lg font-medium text-foreground mb-1">No jobs found</h3>
          <p className="text-sm text-muted-foreground">Create your first job posting to start tracking candidates.</p>
        </div>
      )}
    </div>
  );
}
