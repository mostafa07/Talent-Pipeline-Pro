import React, { useState, useMemo } from "react";
import {
  useListCandidates,
  getListCandidatesQueryKey,
  useCreateCandidate,
  useRestoreCandidate,
} from "@workspace/api-client-react";
import { useAppContext } from "@/lib/context";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useSearch } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { MapPin, Briefcase, Mail, Plus, Search, RotateCcw } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { Users as UsersIcon } from "lucide-react";
import { PageTransition, StaggerContainer, MotionItem } from "@/lib/motion";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  currentTitle: "",
  currentCompany: "",
  location: "",
  linkedinUrl: "",
};

export default function Candidates() {
  const { companyId } = useAppContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [view, setView] = useState<"active" | "archived">("active");

  const searchString = useSearch();
  const hiredFilter =
    new URLSearchParams(searchString).get("status") === "hired" &&
    view === "active";

  const listParams = {
    companyId: companyId!,
    ...(view === "archived" ? { archived: true } : {}),
    ...(hiredFilter ? { status: "hired" as const } : {}),
  };

  const { data: candidates, isLoading } = useListCandidates(listParams, {
    query: {
      enabled: !!companyId,
      queryKey: getListCandidatesQueryKey(listParams),
    },
  });

  const createCandidate = useCreateCandidate();
  const restoreCandidate = useRestoreCandidate();

  const handleRestore = (candidateId: number) => {
    if (!companyId) return;
    restoreCandidate.mutate(
      { candidateId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListCandidatesQueryKey({ companyId, archived: true }),
          });
          queryClient.invalidateQueries({
            queryKey: getListCandidatesQueryKey({ companyId }),
          });
          toast({ title: "Candidate restored." });
        },
        onError: () =>
          toast({
            title: "Failed to restore candidate.",
            variant: "destructive",
          }),
      },
    );
  };

  const filtered = useMemo(() => {
    if (!candidates) return [];
    const q = search.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) =>
      [
        c.firstName,
        c.lastName,
        c.email,
        c.currentTitle,
        c.currentCompany,
        c.location,
      ]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(q)),
    );
  }, [candidates, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !form.firstName.trim() || !form.lastName.trim()) return;
    createCandidate.mutate(
      {
        data: {
          companyId,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email || undefined,
          phone: form.phone || undefined,
          currentTitle: form.currentTitle || undefined,
          currentCompany: form.currentCompany || undefined,
          location: form.location || undefined,
          linkedinUrl: form.linkedinUrl || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListCandidatesQueryKey({ companyId }),
          });
          setForm(emptyForm);
          setOpen(false);
          toast({ title: "Candidate added." });
        },
        onError: (error) => {
          const apiError = error as {
            status?: number;
            data?: {
              error?: string;
              existingCandidateId?: number;
              existingCandidateName?: string;
            };
          };
          if (apiError?.status === 409) {
            const existingId = apiError.data?.existingCandidateId;
            toast({
              title: "Duplicate candidate",
              description:
                apiError.data?.error ??
                "A candidate with this email already exists in this workspace.",
              variant: "destructive",
              action: existingId ? (
                <ToastAction
                  altText="View existing candidate"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/candidates/${existingId}`);
                  }}
                >
                  View
                </ToastAction>
              ) : undefined,
            });
            return;
          }
          toast({
            title: "Failed to add candidate.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <PageTransition className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Candidates</h1>
        {view === "active" && (
          <button
            onClick={() => setOpen(true)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 shadow-sm shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" /> Add Candidate
          </button>
        )}
      </div>

      <div className="inline-flex items-center rounded-md border bg-muted/40 p-1 mb-6">
        <button
          onClick={() => setView("active")}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
            view === "active"
              ? "bg-background shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setView("archived")}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
            view === "archived"
              ? "bg-background shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Archived
        </button>
      </div>

      {hiredFilter && (
        <div className="flex items-center justify-between gap-3 mb-6 px-4 py-2.5 rounded-md border border-primary/30 bg-primary/5">
          <span className="text-sm text-foreground">
            Showing only candidates with a hired application.
          </span>
          <button
            onClick={() => navigate("/candidates")}
            className="text-sm font-medium text-primary hover:underline"
          >
            Clear filter
          </button>
        </div>
      )}

      <div className="relative mb-8 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, title, company, location..."
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      ) : filtered.length ? (
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((candidate) => (
            <MotionItem key={candidate.id}>
            <Link href={`/candidates/${candidate.id}`} className="block h-full">
              <Card className="p-6 transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm cursor-pointer h-full">
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={candidate.avatarUrl || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {candidate.firstName[0]}
                      {candidate.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg">
                      {candidate.firstName} {candidate.lastName}
                    </h3>
                    <div className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <Briefcase className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[180px]">
                        {candidate.currentTitle || "No title"}{" "}
                        {candidate.currentCompany
                          ? `at ${candidate.currentCompany}`
                          : ""}
                      </span>
                    </div>
                  </div>
                </div>

                {candidate.screeningFlag && (
                  <div className="mb-4">
                    <ScreeningTag flag={candidate.screeningFlag} />
                  </div>
                )}

                <div className="space-y-2 text-sm text-muted-foreground">
                  {candidate.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      <span className="truncate">{candidate.email}</span>
                    </div>
                  )}
                  {candidate.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span className="truncate">{candidate.location}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t text-xs text-muted-foreground flex justify-between items-center">
                  <span>
                    {view === "archived" && candidate.archivedAt
                      ? `Archived ${format(
                          new Date(candidate.archivedAt),
                          "MMM d, yyyy",
                        )}`
                      : `Added ${format(
                          new Date(candidate.createdAt),
                          "MMM d, yyyy",
                        )}`}
                  </span>
                  {view === "archived" && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRestore(candidate.id);
                      }}
                      disabled={restoreCandidate.isPending}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </button>
                  )}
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
              <UsersIcon className="w-6 h-6" />
            </EmptyMedia>
            <EmptyTitle>
              {view === "archived"
                ? search
                  ? "No matching archived candidates"
                  : "No archived candidates"
                : hiredFilter
                  ? search
                    ? "No matching hired candidates"
                    : "No hired candidates"
                  : search
                    ? "No matching candidates"
                    : "No candidates"}
            </EmptyTitle>
            <EmptyDescription>
              {view === "archived"
                ? "Candidates you delete are moved here and can be restored."
                : hiredFilter
                  ? search
                    ? "Try a different search term."
                    : "Candidates with a hired application will appear here."
                  : search
                    ? "Try a different search term."
                    : "Add your first candidate to start building your talent pool."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={(e) =>
                    setForm({ ...form, firstName: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={(e) =>
                    setForm({ ...form, lastName: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="currentTitle">Current Title</Label>
                <Input
                  id="currentTitle"
                  value={form.currentTitle}
                  onChange={(e) =>
                    setForm({ ...form, currentTitle: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="currentCompany">Current Company</Label>
                <Input
                  id="currentCompany"
                  value={form.currentCompany}
                  onChange={(e) =>
                    setForm({ ...form, currentCompany: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
                <Input
                  id="linkedinUrl"
                  value={form.linkedinUrl}
                  onChange={(e) =>
                    setForm({ ...form, linkedinUrl: e.target.value })
                  }
                />
              </div>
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
                disabled={createCandidate.isPending}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {createCandidate.isPending ? "Adding..." : "Add Candidate"}
              </button>
            </DialogFooter>
          </form>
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
      className={`inline-block px-2 py-0.5 rounded text-xs font-medium border capitalize ${
        map[flag] ?? "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {flag}
    </span>
  );
}
