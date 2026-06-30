import React from "react";
import { useGetDashboard, getGetDashboardQueryKey, useGetActivity, getGetActivityQueryKey } from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { Briefcase, Users, FileText, CheckCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";

export default function Dashboard() {
  const { companyId } = useAppContext();
  
  const { data: dashboard, isLoading: isLoadingDashboard } = useGetDashboard(
    companyId!,
    { query: { enabled: !!companyId, queryKey: getGetDashboardQueryKey(companyId!) } }
  );

  const { data: activity, isLoading: isLoadingActivity } = useGetActivity(
    companyId!,
    { query: { enabled: !!companyId, queryKey: getGetActivityQueryKey(companyId!) } }
  );

  if (isLoadingDashboard) {
    return <div className="p-8"><div className="animate-pulse h-8 w-48 bg-muted rounded mb-8"></div></div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h1 className="text-3xl font-bold tracking-tight mb-8">Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboard?.openJobs || 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Candidates</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboard?.totalCandidates || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Applications</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboard?.activeApplications || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Hires</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboard?.hires || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded"></div>)}
                </div>
              ) : activity?.length ? (
                <div className="space-y-6">
                  {activity.map(item => (
                    <div key={item.id} className="flex gap-4">
                      <div className="mt-1 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm text-foreground">
                          <span className="font-semibold">{item.actorName || "System"}</span> {item.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(item.createdAt), "MMM d, h:mm a")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">No recent activity.</p>
              )}
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Pipeline Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {dashboard?.stageBreakdown?.length ? (
                <div className="space-y-4">
                  {dashboard.stageBreakdown.map(stage => (
                    <div key={stage.name} className="flex items-center justify-between">
                      <span className="text-sm">{stage.name}</span>
                      <span className="font-medium bg-muted px-2 py-1 rounded text-xs">{stage.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">No active applications.</p>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Sources</CardTitle>
            </CardHeader>
            <CardContent>
              {dashboard?.sourceBreakdown?.length ? (
                <div className="space-y-4">
                  {dashboard.sourceBreakdown.map(source => (
                    <div key={source.source} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{source.source}</span>
                      <span className="font-medium bg-muted px-2 py-1 rounded text-xs">{source.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">No data available.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
