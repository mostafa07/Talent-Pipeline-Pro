import React, { useState, useMemo } from "react";
import {
  useListJobs,
  getListJobsQueryKey,
  useCreateJob,
  useReorderJobs,
  type Job,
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
  GripVertical,
  ArrowUpDown,
  SlidersHorizontal,
} from "lucide-react";
import { Link } from "wouter";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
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

type JobSort =
  | "manual"
  | "newest"
  | "oldest"
  | "title"
  | "candidates"
  | "status";

const SORT_LABELS: Record<JobSort, string> = {
  manual: "Manual order",
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title (A-Z)",
  candidates: "Most candidates",
  status: "Status",
};

type JobFieldKey =
  | "department"
  | "location"
  | "candidateCount"
  | "status"
  | "createdDate";

const JOB_FIELDS: { key: JobFieldKey; label: string }[] = [
  { key: "department", label: "Department" },
  { key: "location", label: "Location" },
  { key: "candidateCount", label: "Candidate count" },
  { key: "status", label: "Status" },
  { key: "createdDate", label: "Created date" },
];

const SORT_KEY = "talentflow_jobs_sort";
const FIELDS_KEY = "talentflow_jobs_fields";

const STATUS_RANK: Record<string, number> = { open: 0, draft: 1, closed: 2 };

function loadSort(): JobSort {
  if (typeof window === "undefined") return "manual";
  const raw = window.localStorage.getItem(SORT_KEY);
  if (raw && raw in SORT_LABELS) return raw as JobSort;
  return "manual";
}

function loadFields(): Record<JobFieldKey, boolean> {
  const all = Object.fromEntries(
    JOB_FIELDS.map((f) => [f.key, true]),
  ) as Record<JobFieldKey, boolean>;
  if (typeof window === "undefined") return all;
  try {
    const raw = window.localStorage.getItem(FIELDS_KEY);
    if (!raw) return all;
    const parsed = JSON.parse(raw) as Partial<Record<JobFieldKey, boolean>>;
    return { ...all, ...parsed };
  } catch {
    return all;
  }
}

function JobCardBody({
  job,
  fields,
  handle,
}: {
  job: Job;
  fields: Record<JobFieldKey, boolean>;
  handle?: React.ReactNode;
}) {
  return (
    <Card className="p-6 transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 cursor-pointer">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          {handle}
          <div>
            <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
              {job.title}
            </h2>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              {fields.department && job.department && (
                <div className="flex items-center gap-1">
                  <BriefcaseIcon className="w-4 h-4" />
                  {job.department}
                </div>
              )}
              {fields.location && job.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {job.location}
                </div>
              )}
              {fields.candidateCount && (
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {job.candidateCount || 0} candidates
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          {fields.status && (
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
          )}
          {fields.createdDate && (
            <span className="text-xs text-muted-foreground">
              Created {format(new Date(job.createdAt), "MMM d, yyyy")}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}

function SortableJobCard({
  job,
  fields,
}: {
  job: Job;
  fields: Record<JobFieldKey, boolean>;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `job-${job.id}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handle = (
    <button
      type="button"
      className="text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing touch-none mt-1 flex-shrink-0"
      aria-label="Drag to reorder job"
      title="Drag to reorder"
      onClick={(e) => e.preventDefault()}
      {...attributes}
      {...listeners}
    >
      <GripVertical className="w-5 h-5" />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`block group ${isDragging ? "opacity-50" : ""}`}
    >
      <Link href={`/jobs/${job.id}`} className="block">
        <JobCardBody job={job} fields={fields} handle={handle} />
      </Link>
    </div>
  );
}

export default function Jobs() {
  const { companyId } = useAppContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [department, setDepartment] = useState("all");
  const [sort, setSort] = useState<JobSort>(loadSort);
  const [fields, setFields] =
    useState<Record<JobFieldKey, boolean>>(loadFields);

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
  const reorderJobs = useReorderJobs();

  const updateSort = (value: JobSort) => {
    setSort(value);
    window.localStorage.setItem(SORT_KEY, value);
  };

  const toggleField = (key: JobFieldKey) => {
    setFields((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      window.localStorage.setItem(FIELDS_KEY, JSON.stringify(next));
      return next;
    });
  };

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

  const sorted = useMemo(() => {
    const arr = [...filtered];
    switch (sort) {
      case "newest":
        arr.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        break;
      case "oldest":
        arr.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
        break;
      case "title":
        arr.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "candidates":
        arr.sort((a, b) => (b.candidateCount || 0) - (a.candidateCount || 0));
        break;
      case "status":
        arr.sort(
          (a, b) =>
            (STATUS_RANK[a.status] ?? 99) - (STATUS_RANK[b.status] ?? 99),
        );
        break;
      case "manual":
      default:
        // Server returns rows in manual (position) order already.
        break;
    }
    return arr;
  }, [filtered, sort]);

  // Manual drag is only meaningful when the full, unfiltered list is shown in
  // server (position) order — otherwise indices wouldn't map to real positions.
  const canReorder =
    sort === "manual" &&
    !search.trim() &&
    statusFilter === "all" &&
    department === "all";

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !companyId) return;
    const ids = sorted.map((j) => j.id);
    const from = ids.indexOf(Number(String(active.id).replace("job-", "")));
    const to = ids.indexOf(Number(String(over.id).replace("job-", "")));
    if (from === -1 || to === -1) return;

    const newOrder = arrayMove(sorted, from, to);
    const key = getListJobsQueryKey({ companyId });
    const prev = queryClient.getQueryData<Job[]>(key);
    queryClient.setQueryData(key, newOrder);

    reorderJobs.mutate(
      { data: { companyId, jobIds: newOrder.map((j) => j.id) } },
      {
        onSuccess: (data) => queryClient.setQueryData(key, data),
        onError: () => {
          if (prev) queryClient.setQueryData(key, prev);
          toast({
            title: "Failed to save order.",
            variant: "destructive",
          });
        },
      },
    );
  };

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
        <Select
          value={sort}
          onValueChange={(v) => updateSort(v as JobSort)}
        >
          <SelectTrigger className="w-full sm:w-44">
            <ArrowUpDown className="w-4 h-4 mr-1 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as JobSort[]).map((key) => (
              <SelectItem key={key} value={key}>
                {SORT_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <button
              className="inline-flex items-center justify-center gap-2 px-3 h-10 rounded-md border text-sm font-medium hover:bg-muted transition-colors"
              title="Customize fields"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Customize
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-56" align="end">
            <div className="space-y-3">
              <p className="text-sm font-medium">Visible fields</p>
              <div className="space-y-2.5">
                {JOB_FIELDS.map((f) => (
                  <label
                    key={f.key}
                    className="flex items-center gap-2.5 text-sm cursor-pointer"
                  >
                    <Checkbox
                      checked={fields[f.key]}
                      onCheckedChange={() => toggleField(f.key)}
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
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
      ) : sorted.length ? (
        canReorder ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sorted.map((j) => `job-${j.id}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid gap-4">
                {sorted.map((job) => (
                  <SortableJobCard key={job.id} job={job} fields={fields} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        ) : (
          <StaggerContainer className="grid gap-4">
            {sorted.map((job) => (
              <MotionItem key={job.id}>
                <Link href={`/jobs/${job.id}`} className="block group">
                  <JobCardBody job={job} fields={fields} />
                </Link>
              </MotionItem>
            ))}
          </StaggerContainer>
        )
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
