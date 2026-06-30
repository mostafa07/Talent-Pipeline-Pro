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
  useListCandidates,
  getListCandidatesQueryKey,
  useGetCompany,
  getGetCompanyQueryKey,
  type Stage,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { KanbanBoard, type GroupByField } from "@/components/kanban-board";
import { MapPin, Briefcase, Plus, Sparkles } from "lucide-react";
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

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [headHuntingOpen, setHeadHuntingOpen] = useState(false);
  const [upsellOpen, setUpsellOpen] = useState(false);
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
        <div className="animate-pulse h-8 w-64 bg-muted rounded mb-4"></div>
        <div className="animate-pulse h-4 w-96 bg-muted rounded mb-8"></div>
        <div className="flex-1 flex gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-[300px] bg-muted/50 rounded-lg animate-pulse"
            ></div>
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
    </PageTransition>
  );
}
