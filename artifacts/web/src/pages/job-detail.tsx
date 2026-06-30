import React, { useState } from "react";
import { useParams } from "wouter";
import {
  useGetJob,
  getGetJobQueryKey,
  useListStages,
  getListStagesQueryKey,
  useListJobApplications,
  getListJobApplicationsQueryKey,
  useUpdateApplication,
  useUpdateJob,
  useCreateApplication,
  useUpdateStage,
  useCreateStage,
  useDeleteStage,
  useReorderApplications,
  useListCandidates,
  getListCandidatesQueryKey,
  useGetCompany,
  getGetCompanyQueryKey,
  useRecommendCandidates,
  useJobLeaderboard,
  type Stage,
} from "@workspace/api-client-react";
import type {
  RecommendedCandidate,
  LeaderboardEntry,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { KanbanBoard, type GroupByField } from "@/components/kanban-board";
import { MapPin, Briefcase, Plus, Sparkles, Trophy, UserPlus } from "lucide-react";
import {
  HeadHuntingDialog,
  HeadHuntingUpsell,
} from "@/components/head-hunting-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { JobAiGenerate } from "@/components/job-ai-generate";

export default function JobDetail() {
  const { jobId: jobIdStr } = useParams();
  const jobId = parseInt(jobIdStr!, 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: job, isLoading: isJobLoading } = useGetJob(jobId, {
    query: { enabled: !!jobId, queryKey: getGetJobQueryKey(jobId) },
  });

  const { data: stages = [], isLoading: isStagesLoading } = useListStages(
    jobId,
    { query: { enabled: !!jobId, queryKey: getListStagesQueryKey(jobId) } },
  );

  const { data: applications = [], isLoading: isAppsLoading } =
    useListJobApplications(jobId, {
      query: {
        enabled: !!jobId,
        queryKey: getListJobApplicationsQueryKey(jobId),
      },
    });

  const companyId = job?.companyId;
  const { data: company } = useGetCompany(companyId!, {
    query: {
      enabled: !!companyId,
      queryKey: getGetCompanyQueryKey(companyId!),
    },
  });
  const isPro = company?.plan === "pro";

  const { data: candidates = [] } = useListCandidates(
    { companyId: companyId! },
    {
      query: {
        enabled: !!companyId,
        queryKey: getListCandidatesQueryKey({ companyId: companyId! }),
      },
    },
  );

  const updateApplication = useUpdateApplication();
  const updateJob = useUpdateJob();
  const createApplication = useCreateApplication();
  const updateStage = useUpdateStage();
  const createStage = useCreateStage();
  const deleteStage = useDeleteStage();
  const reorderApplications = useReorderApplications();
  const recommendCandidates = useRecommendCandidates();
  const jobLeaderboard = useJobLeaderboard();

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [headHuntingOpen, setHeadHuntingOpen] = useState(false);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [recsOpen, setRecsOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendedCandidate[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const [source, setSource] = useState("portal");
  const [groupBy, setGroupBy] = useState<GroupByField>(() => {
    const stored = localStorage.getItem(`talentflow_board_groupby_${jobId}`);
    return (stored as GroupByField) || "none";
  });

  const handleGroupByChange = (value: string) => {
    const next = value as GroupByField;
    setGroupBy(next);
    localStorage.setItem(`talentflow_board_groupby_${jobId}`, next);
  };

  const handleStatusChange = (status: string) => {
    if (!job || job.status === status) return;
    updateJob.mutate(
      { jobId, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetJobQueryKey(jobId) });
          toast({ title: `Job marked ${status}.` });
        },
        onError: () =>
          toast({ title: "Failed to update status.", variant: "destructive" }),
      },
    );
  };
  const [editForm, setEditForm] = useState({
    title: "",
    department: "",
    location: "",
    employmentType: "full_time",
    description: "",
    requirements: "",
    status: "open",
  });

  const existingCandidateIds = new Set(applications.map((a) => a.candidateId));
  const availableCandidates = candidates.filter(
    (c) => !existingCandidateIds.has(c.id),
  );

  const handleMoveApplication = (applicationId: number, stageId: number) => {
    queryClient.setQueryData(
      getListJobApplicationsQueryKey(jobId),
      (old: any) => {
        if (!old) return old;
        return old.map((app: any) =>
          app.id === applicationId ? { ...app, stageId } : app,
        );
      },
    );

    updateApplication.mutate(
      { applicationId, data: { stageId } },
      {
        onError: () => {
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
        },
      },
    );
  };

  const handleReorderApplications = (
    stageId: number,
    orderedIds: number[],
  ) => {
    const rank = new Map(orderedIds.map((id, idx) => [id, idx]));
    queryClient.setQueryData(
      getListJobApplicationsQueryKey(jobId),
      (old: any) => {
        if (!old) return old;
        return old.map((app: any) =>
          rank.has(app.id) ? { ...app, position: rank.get(app.id) } : app,
        );
      },
    );

    reorderApplications.mutate(
      { jobId, data: { stageId, applicationIds: orderedIds } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
        },
        onError: () => {
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
          toast({
            title: "Failed to reorder candidates.",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleReorderStages = (orderedStageIds: number[]) => {
    const byId = new Map(stages.map((s) => [s.id, s]));
    queryClient.setQueryData(
      getListStagesQueryKey(jobId),
      orderedStageIds
        .map((id, idx) => {
          const s = byId.get(id);
          return s ? { ...s, position: idx } : undefined;
        })
        .filter(Boolean),
    );

    Promise.all(
      orderedStageIds.map((id, idx) => {
        const original = byId.get(id);
        if (!original || original.position === idx) return Promise.resolve();
        return updateStage.mutateAsync({
          stageId: id,
          data: { position: idx },
        });
      }),
    )
      .then(() => {
        queryClient.invalidateQueries({
          queryKey: getListStagesQueryKey(jobId),
        });
      })
      .catch(() => {
        queryClient.invalidateQueries({
          queryKey: getListStagesQueryKey(jobId),
        });
        toast({ title: "Failed to reorder stages.", variant: "destructive" });
      });
  };

  const handleUpdateStage = (
    stageId: number,
    data: { name?: string; color?: string; notifyOnMove?: boolean },
  ) => {
    queryClient.setQueryData(
      getListStagesQueryKey(jobId),
      (old: Stage[] | undefined) =>
        old?.map((s) => (s.id === stageId ? { ...s, ...data } : s)),
    );
    updateStage.mutate(
      { stageId, data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListStagesQueryKey(jobId),
          });
        },
        onError: () => {
          queryClient.invalidateQueries({
            queryKey: getListStagesQueryKey(jobId),
          });
          toast({ title: "Failed to update stage.", variant: "destructive" });
        },
      },
    );
  };

  const handleCreateStage = (data: { name: string; color: string }) => {
    createStage.mutate(
      { jobId, data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListStagesQueryKey(jobId),
          });
          toast({ title: "Stage added." });
        },
        onError: () =>
          toast({ title: "Failed to add stage.", variant: "destructive" }),
      },
    );
  };

  const handleDeleteStage = (stageId: number) => {
    deleteStage.mutate(
      { stageId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListStagesQueryKey(jobId),
          });
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
          toast({ title: "Stage removed." });
        },
        onError: () =>
          toast({ title: "Failed to remove stage.", variant: "destructive" }),
      },
    );
  };

  const handleAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) return;
    createApplication.mutate(
      {
        data: {
          jobId,
          candidateId: parseInt(selectedCandidate, 10),
          source,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
          setSelectedCandidate("");
          setAddOpen(false);
          toast({ title: "Candidate added to pipeline." });
        },
        onError: () =>
          toast({
            title: "Failed to add candidate.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleRecommend = () => {
    setRecsOpen(true);
    recommendCandidates.mutate(
      { jobId },
      {
        onSuccess: (data) => setRecommendations(data),
        onError: () =>
          toast({
            title: "Failed to load recommendations.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleLeaderboard = () => {
    setLeaderboardOpen(true);
    jobLeaderboard.mutate(
      { jobId },
      {
        onSuccess: (data) => setLeaderboard(data),
        onError: () =>
          toast({
            title: "Failed to load leaderboard.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleAddRecommended = (candidateId: number) => {
    createApplication.mutate(
      { data: { jobId, candidateId, source: "other" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListJobApplicationsQueryKey(jobId),
          });
          setRecommendations((prev) =>
            prev.filter((r) => r.candidate.id !== candidateId),
          );
          toast({ title: "Candidate added to pipeline." });
        },
        onError: () =>
          toast({ title: "Failed to add candidate.", variant: "destructive" }),
      },
    );
  };

  const openEdit = () => {
    if (!job) return;
    setEditForm({
      title: job.title,
      department: job.department ?? "",
      location: job.location ?? "",
      employmentType: job.employmentType ?? "full_time",
      description: job.description ?? "",
      requirements: job.requirements ?? "",
      status: job.status,
    });
    setEditOpen(true);
  };

  const handleEditJob = (e: React.FormEvent) => {
    e.preventDefault();
    updateJob.mutate(
      {
        jobId,
        data: {
          title: editForm.title.trim() || undefined,
          department: editForm.department || undefined,
          location: editForm.location || undefined,
          employmentType: editForm.employmentType || undefined,
          description: editForm.description || undefined,
          requirements: editForm.requirements || undefined,
          status: editForm.status || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetJobQueryKey(jobId) });
          setEditOpen(false);
          toast({ title: "Job updated." });
        },
        onError: () =>
          toast({ title: "Failed to update job.", variant: "destructive" }),
      },
    );
  };

  if (isJobLoading || isStagesLoading) {
    return (
      <div className="p-8 h-full flex flex-col">
        <Skeleton className="h-8 w-64 rounded mb-4" />
        <Skeleton className="h-4 w-96 rounded mb-8" />
        <div className="flex-1 flex gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="w-[300px] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!job) return <div className="p-8">Job not found</div>;

  return (
    <PageTransition className="p-8 h-full flex flex-col">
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
            <div>{job.employmentType?.replace("_", " ")}</div>
            <div className="text-xs bg-muted px-2 py-0.5 rounded text-foreground capitalize">
              {job.status}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className="flex gap-2">
            <button
              onClick={handleLeaderboard}
              className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" /> Leaderboard
            </button>
            <button
              onClick={handleRecommend}
              className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Recommended
            </button>
            <button
              onClick={openEdit}
              className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
            >
              Edit Job
            </button>
            <button
              onClick={() =>
                isPro ? setHeadHuntingOpen(true) : setUpsellOpen(true)
              }
              className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Head Hunting AI
            </button>
            <button
              onClick={() => setAddOpen(true)}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Candidate
            </button>
          </div>
          <div className="flex items-center gap-1 rounded-md border p-0.5">
            {(["open", "draft", "closed"] as const).map((s) => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                disabled={updateJob.isPending}
                className={`px-3 py-1 rounded text-xs font-medium capitalize transition-colors disabled:opacity-50 ${
                  job.status === s
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mb-4 flex-shrink-0">
        <span className="text-sm text-muted-foreground">Group by</span>
        <Select value={groupBy} onValueChange={handleGroupByChange}>
          <SelectTrigger className="w-40 h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No grouping</SelectItem>
            <SelectItem value="source">Source</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        {isAppsLoading ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Loading applications...
          </div>
        ) : (
          <KanbanBoard
            stages={stages}
            applications={applications}
            onMoveApplication={handleMoveApplication}
            groupBy={groupBy}
            onReorderStages={handleReorderStages}
            onUpdateStage={handleUpdateStage}
            onCreateStage={handleCreateStage}
            onDeleteStage={handleDeleteStage}
            onReorderApplications={handleReorderApplications}
            prefsKey={jobId}
          />
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Candidate to Pipeline</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCandidate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Candidate</Label>
              <Select
                value={selectedCandidate}
                onValueChange={setSelectedCandidate}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a candidate" />
                </SelectTrigger>
                <SelectContent>
                  {availableCandidates.length ? (
                    availableCandidates.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.firstName} {c.lastName}
                        {c.currentTitle ? ` — ${c.currentTitle}` : ""}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      No available candidates. Add candidates first.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Source</Label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="portal">Career Portal</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="referral">Referral</SelectItem>
                  <SelectItem value="agency">Agency</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createApplication.isPending || !selectedCandidate}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {createApplication.isPending ? "Adding..." : "Add to Pipeline"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Job</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditJob} className="space-y-4">
            <JobAiGenerate
              companyId={job.companyId}
              onGenerated={(draft) =>
                setEditForm((prev) => ({
                  ...prev,
                  title: draft.title || prev.title,
                  department: draft.department ?? prev.department,
                  location: draft.location ?? prev.location,
                  employmentType: draft.employmentType || prev.employmentType,
                  description: draft.description || prev.description,
                  requirements: draft.requirements || prev.requirements,
                }))
              }
            />
            <div className="space-y-1.5">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-department">Department</Label>
                <Input
                  id="edit-department"
                  value={editForm.department}
                  onChange={(e) =>
                    setEditForm({ ...editForm, department: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-location">Location</Label>
                <Input
                  id="edit-location"
                  value={editForm.location}
                  onChange={(e) =>
                    setEditForm({ ...editForm, location: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Employment Type</Label>
                <Select
                  value={editForm.employmentType}
                  onValueChange={(v) =>
                    setEditForm({ ...editForm, employmentType: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_time">Full-time</SelectItem>
                    <SelectItem value="part_time">Part-time</SelectItem>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="internship">Internship</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(v) => setEditForm({ ...editForm, status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
                placeholder="Role overview and responsibilities"
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-requirements">Requirements</Label>
              <Textarea
                id="edit-requirements"
                value={editForm.requirements}
                onChange={(e) =>
                  setEditForm({ ...editForm, requirements: e.target.value })
                }
                placeholder="Required skills and experience (used for AI candidate analysis)"
                rows={3}
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateJob.isPending}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {updateJob.isPending ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <HeadHuntingDialog
        jobId={jobId}
        open={headHuntingOpen}
        onOpenChange={setHeadHuntingOpen}
      />
      <HeadHuntingUpsell open={upsellOpen} onOpenChange={setUpsellOpen} />

      <Dialog open={leaderboardOpen} onOpenChange={setLeaderboardOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" /> AI Applicant Leaderboard
            </DialogTitle>
          </DialogHeader>
          {jobLeaderboard.isPending ? (
            <div className="py-12 text-center text-muted-foreground">
              Ranking applicants...
            </div>
          ) : leaderboard.length ? (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {leaderboard.map((entry, idx) => (
                <a
                  key={entry.applicationId}
                  href={`/applications/${entry.applicationId}`}
                  className="flex items-start gap-3 p-3 border rounded-lg hover:border-primary/50 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{entry.candidateName}</span>
                      {entry.screeningFlag && (
                        <ScreeningTag flag={entry.screeningFlag} />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {entry.rationale}
                    </p>
                  </div>
                  <div className="text-sm font-bold text-primary flex-shrink-0">
                    {entry.score}
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              No applicants to rank yet.
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={recsOpen} onOpenChange={setRecsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" /> Recommended Past Applicants
            </DialogTitle>
          </DialogHeader>
          {recommendCandidates.isPending ? (
            <div className="py-12 text-center text-muted-foreground">
              Finding strong matches...
            </div>
          ) : recommendations.length ? (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {recommendations.map((rec) => (
                <div
                  key={rec.candidate.id}
                  className="flex items-start gap-3 p-3 border rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <a
                        href={`/candidates/${rec.candidate.id}`}
                        className="font-semibold hover:text-primary"
                      >
                        {rec.candidate.firstName} {rec.candidate.lastName}
                      </a>
                      {rec.candidate.currentTitle && (
                        <span className="text-xs text-muted-foreground">
                          {rec.candidate.currentTitle}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {rec.reason}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <div className="text-sm font-bold text-primary">
                      {rec.score}
                    </div>
                    <button
                      onClick={() => handleAddRecommended(rec.candidate.id)}
                      disabled={createApplication.isPending}
                      className="flex items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-50"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              No past applicants to recommend.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}

function ScreeningTag({ flag }: { flag: string }) {
  const map: Record<string, string> = {
    recommended: "bg-green-100 text-green-700 border-green-200",
    review: "bg-amber-100 text-amber-800 border-amber-200",
    unlikely: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <span
      className={`px-1.5 py-0.5 rounded text-[10px] font-medium border capitalize ${
        map[flag] ?? "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {flag}
    </span>
  );
}
