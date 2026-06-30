import React, { useState, useMemo } from "react";
import {
  useListJobs,
  getListJobsQueryKey,
  useCreateJob,
} from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import {
  MapPin,
  Briefcase as BriefcaseIcon,
  Users,
  Plus,
  Search,
} from "lucide-react";
import { Link } from "wouter";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { PageTransition, StaggerContainer, MotionItem } from "@/lib/motion";
import { JobAiGenerate } from "@/components/job-ai-generate";

const emptyForm = {
  title: "",
  department: "",
  location: "",
  employmentType: "full_time",
  description: "",
  requirements: "",
  status: "open",
};

export default function Jobs() {
  const { companyId } = useAppContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [department, setDepartment] = useState("all");

  const { data: jobs, isLoading } = useListJobs(
    { companyId: companyId! },
    {
      query: {
        enabled: !!companyId,
        queryKey: getListJobsQueryKey({ companyId: companyId! }),
      },
    },
  );

  const createJob = useCreateJob();

  const departments = useMemo(() => {
    const set = new Set<string>();
    jobs?.forEach((j) => j.department && set.add(j.department));
    return [...set].sort();
  }, [jobs]);

  const filtered = useMemo(() => {
    if (!jobs) return [];
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (statusFilter !== "all" && job.status !== statusFilter) return false;
      if (department !== "all" && job.department !== department) return false;
      if (q) {
        const haystack = [job.title, job.department, job.location]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, search, statusFilter, department]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !form.title.trim()) return;
    createJob.mutate(
      {
        data: {
          companyId,
          title: form.title.trim(),
          department: form.department || undefined,
          location: form.location || undefined,
          employmentType: form.employmentType || undefined,
          description: form.description || undefined,
          requirements: form.requirements || undefined,
          status: form.status || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListJobsQueryKey({ companyId }),
          });
          setForm(emptyForm);
          setOpen(false);
          toast({ title: "Job created." });
        },
        onError: () =>
          toast({ title: "Failed to create job.", variant: "destructive" }),
      },
    );
  };

  return (
    <PageTransition className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
        <button
          onClick={() => setOpen(true)}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 shadow-sm shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" /> Create Job
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, department, location..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {departments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setDepartment("all")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              department === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "hover:bg-muted"
            }`}
          >
            All departments
          </button>
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setDepartment(dept)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                department === dept
                  ? "bg-primary text-primary-foreground border-primary"
                  : "hover:bg-muted"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      ) : filtered.length ? (
        <StaggerContainer className="grid gap-4">
          {filtered.map((job) => (
            <MotionItem key={job.id}>
            <Link href={`/jobs/${job.id}`} className="block group">
              <Card className="p-6 transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm cursor-pointer">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
                      {job.title}
                    </h2>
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
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                      ${
                        job.status === "open"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : job.status === "draft"
                            ? "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }
                    `}
                    >
                      {job.status}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Created {format(new Date(job.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
            </MotionItem>
          ))}
        </StaggerContainer>
      ) : (
        <Empty className="py-20 bg-muted/30 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BriefcaseIcon className="w-6 h-6" />
            </EmptyMedia>
            <EmptyTitle>
              {jobs?.length ? "No matching jobs" : "No jobs found"}
            </EmptyTitle>
            <EmptyDescription>
              {jobs?.length
                ? "Try adjusting your search or filters."
                : "Create your first job posting to start tracking candidates."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Job</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <JobAiGenerate
              companyId={companyId!}
              onGenerated={(draft) =>
                setForm((prev) => ({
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
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Senior Software Engineer"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={form.department}
                  onChange={(e) =>
                    setForm({ ...form, department: e.target.value })
                  }
                  placeholder="Engineering"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="Remote"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Employment Type</Label>
                <Select
                  value={form.employmentType}
                  onValueChange={(v) => setForm({ ...form, employmentType: v })}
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
                  value={form.status}
                  onValueChange={(v) => setForm({ ...form, status: v })}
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
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Role overview and responsibilities"
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="requirements">Requirements</Label>
              <Textarea
                id="requirements"
                value={form.requirements}
                onChange={(e) =>
                  setForm({ ...form, requirements: e.target.value })
                }
                placeholder="Required skills and experience (used for AI candidate analysis)"
                rows={3}
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createJob.isPending}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {createJob.isPending ? "Creating..." : "Create Job"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
