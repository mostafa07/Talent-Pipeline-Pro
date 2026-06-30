import { useRoute, Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCandidateApplication,
  getGetCandidateApplicationQueryKey,
  useWithdrawCandidateApplication,
  getListCandidateApplicationsQueryKey,
} from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";
import { ArrowLeft, Building2, MapPin, Calendar, Video } from "lucide-react";

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "withdrawn") return "destructive";
  if (status === "active") return "default";
  return "secondary";
}

export default function CandidateApplicationDetail() {
  const [, params] = useRoute("/portal/applications/:id");
  const [, navigate] = useLocation();
  const id = params ? parseInt(params.id, 10) : NaN;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: app, isLoading, isError } = useGetCandidateApplication(id, {
    query: { enabled: !Number.isNaN(id), queryKey: getGetCandidateApplicationQueryKey(id) },
  });

  const withdraw = useWithdrawCandidateApplication();

  const handleWithdraw = () => {
    withdraw.mutate(
      { applicationId: id },
      {
        onSuccess: () => {
          toast({ title: "Application withdrawn." });
          queryClient.invalidateQueries({ queryKey: getGetCandidateApplicationQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListCandidateApplicationsQueryKey() });
        },
        onError: () => toast({ title: "Failed to withdraw application.", variant: "destructive" }),
      },
    );
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="h-64 bg-muted rounded-lg animate-pulse" />
      </div>
    );
  }

  if (isError || !app) {
    return (
      <PageTransition className="p-8 max-w-3xl mx-auto space-y-6">
        <Link href="/portal" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Back to applications
        </Link>
        <Card className="p-12 text-center">
          <h2 className="text-lg font-semibold">Application not found</h2>
          <p className="text-muted-foreground mt-1">This application may no longer be available.</p>
        </Card>
      </PageTransition>
    );
  }

  const job = app.job;
  const canWithdraw = app.status !== "withdrawn";

  return (
    <PageTransition className="p-8 max-w-3xl mx-auto space-y-6">
      <button
        onClick={() => navigate("/portal")}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" /> Back to applications
      </button>

      <Card className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{job?.title || "Role"}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-2">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                {job?.companyName}
              </span>
              {job?.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {job.location}
                </span>
              )}
            </div>
          </div>
          <Badge variant={statusVariant(app.status)} className="capitalize shrink-0">
            {app.status}
          </Badge>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {app.stageName && (
            <span className="rounded-md bg-muted px-2.5 py-1 text-muted-foreground">
              Stage: <span className="text-foreground font-medium">{app.stageName}</span>
            </span>
          )}
          <span className="text-muted-foreground">
            Applied {new Date(app.appliedAt).toLocaleDateString()}
          </span>
        </div>

        {canWithdraw && (
          <div className="mt-6 pt-6 border-t">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive hover:text-destructive">
                  Withdraw application
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Withdraw this application?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will notify the hiring team that you are no longer interested in this role.
                    You can't undo this.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleWithdraw} disabled={withdraw.isPending}>
                    {withdraw.isPending ? "Withdrawing..." : "Withdraw"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </Card>

      {job?.description && (
        <Card className="p-6">
          <h2 className="font-semibold mb-2">About the role</h2>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {job.description}
          </p>
        </Card>
      )}

      <Card className="p-6">
        <h2 className="font-semibold mb-4">Interviews</h2>
        {app.interviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No interviews scheduled yet.</p>
        ) : (
          <div className="space-y-3">
            {app.interviews.map((iv) => (
              <div key={iv.id} className="rounded-lg border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium capitalize">{iv.type} interview</div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(iv.scheduledAt).toLocaleString()}
                      </span>
                      {iv.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5" />
                          {iv.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge variant="secondary" className="capitalize shrink-0">
                    {iv.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </PageTransition>
  );
}
