import React, { useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetCandidate,
  getGetCandidateQueryKey,
  getListCandidatesQueryKey,
  useUpdateCandidate,
  useCreateResume,
  useDeleteCandidate,
  useRestoreCandidate,
  usePermanentlyDeleteCandidate,
  useParseResume,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Trash2, RotateCcw, Archive, FileText } from "lucide-react";
import { useUpload } from "@workspace/object-storage-web";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MapPin,
  Mail,
  Phone,
  Linkedin,
  Calendar,
  Download,
  UploadCloud,
  Sparkles,
  GraduationCap,
  Briefcase,
} from "lucide-react";
import { PageTransition } from "@/lib/motion";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  validateUploadFile,
  MAX_UPLOAD_LABEL,
  ALLOWED_TYPES_LABEL,
} from "@/lib/uploadValidation";
import { ResumeViewer } from "@/components/resume-viewer";
import type { Resume } from "@workspace/api-client-react";
import { Eye } from "lucide-react";

export default function CandidateDetail() {
  const { id: idStr } = useParams();
  const id = parseInt(idStr!, 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: candidate, isLoading } = useGetCandidate(id, {
    query: { enabled: !!id, queryKey: getGetCandidateQueryKey(id) },
  });

  const updateCandidate = useUpdateCandidate();
  const createResume = useCreateResume();
  const deleteCandidate = useDeleteCandidate();
  const restoreCandidate = useRestoreCandidate();
  const permanentlyDeleteCandidate = usePermanentlyDeleteCandidate();
  const [, navigate] = useLocation();
  const parseResume = useParseResume();

  const [editOpen, setEditOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [permanentOpen, setPermanentOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    currentTitle: "",
    currentCompany: "",
    location: "",
    linkedinUrl: "",
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerResume, setViewerResume] = useState<Resume | null>(null);
  const { uploadFile, isUploading } = useUpload();

  const openViewer = (resume: Resume) => {
    setViewerResume(resume);
    setViewerOpen(true);
  };

  const openEdit = () => {
    if (!candidate) return;
    setEditForm({
      firstName: candidate.firstName,
      lastName: candidate.lastName,
      email: candidate.email ?? "",
      phone: candidate.phone ?? "",
      currentTitle: candidate.currentTitle ?? "",
      currentCompany: candidate.currentCompany ?? "",
      location: candidate.location ?? "",
      linkedinUrl: candidate.linkedinUrl ?? "",
    });
    setEditOpen(true);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.firstName.trim() || !editForm.lastName.trim()) return;
    updateCandidate.mutate(
      {
        candidateId: id,
        data: {
          firstName: editForm.firstName.trim(),
          lastName: editForm.lastName.trim(),
          email: editForm.email || undefined,
          phone: editForm.phone || undefined,
          currentTitle: editForm.currentTitle || undefined,
          currentCompany: editForm.currentCompany || undefined,
          location: editForm.location || undefined,
          linkedinUrl: editForm.linkedinUrl || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetCandidateQueryKey(id),
          });
          setEditOpen(false);
          toast({ title: "Profile updated." });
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
              action:
                existingId && existingId !== id ? (
                  <ToastAction
                    altText="View existing candidate"
                    onClick={() => {
                      setEditOpen(false);
                      navigate(`/candidates/${existingId}`);
                    }}
                  >
                    View
                  </ToastAction>
                ) : undefined,
            });
            return;
          }
          toast({ title: "Failed to update profile.", variant: "destructive" });
        },
      },
    );
  };

  const invalidateLists = () => {
    if (!candidate) return;
    queryClient.invalidateQueries({
      queryKey: getListCandidatesQueryKey({ companyId: candidate.companyId }),
    });
    queryClient.invalidateQueries({
      queryKey: getListCandidatesQueryKey({
        companyId: candidate.companyId,
        archived: true,
      }),
    });
  };

  const handleDelete = () => {
    deleteCandidate.mutate(
      { candidateId: id },
      {
        onSuccess: () => {
          invalidateLists();
          setDeleteOpen(false);
          toast({
            title: "Candidate archived.",
            description: "You can restore them from the Archived view.",
          });
          navigate("/candidates");
        },
        onError: () =>
          toast({
            title: "Failed to archive candidate.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleRestore = () => {
    restoreCandidate.mutate(
      { candidateId: id },
      {
        onSuccess: () => {
          invalidateLists();
          queryClient.invalidateQueries({
            queryKey: getGetCandidateQueryKey(id),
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

  const handleParse = (resumeId: number) => {
    parseResume.mutate(
      { candidateId: id, resumeId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetCandidateQueryKey(id),
          });
          toast({ title: "Resume parsed." });
        },
        onError: () =>
          toast({ title: "Failed to parse resume.", variant: "destructive" }),
      },
    );
  };

  const handlePermanentDelete = () => {
    permanentlyDeleteCandidate.mutate(
      { candidateId: id },
      {
        onSuccess: () => {
          invalidateLists();
          setPermanentOpen(false);
          toast({ title: "Candidate permanently deleted." });
          navigate("/candidates");
        },
        onError: () =>
          toast({
            title: "Failed to delete candidate.",
            variant: "destructive",
          }),
      },
    );
  };

  const selectResumeFile = (file: File | null) => {
    if (!file) {
      setResumeFile(null);
      return;
    }
    const error = validateUploadFile(file);
    if (error) {
      toast({ title: error, variant: "destructive" });
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeFile) return;

    const error = validateUploadFile(resumeFile);
    if (error) {
      toast({ title: error, variant: "destructive" });
      return;
    }

    const uploaded = await uploadFile(resumeFile);
    if (!uploaded) {
      toast({ title: "Failed to upload file.", variant: "destructive" });
      return;
    }

    createResume.mutate(
      {
        candidateId: id,
        data: {
          fileName: resumeFile.name,
          fileUrl: uploaded.objectPath,
          contentType: resumeFile.type || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetCandidateQueryKey(id),
          });
          setResumeFile(null);
          setUploadOpen(false);
          toast({ title: "Document uploaded." });
        },
        onError: () =>
          toast({ title: "Failed to add document.", variant: "destructive" }),
      },
    );
  };

  if (isLoading) {
    return (
      <div className="p-8 space-y-8">
        <Skeleton className="h-32 rounded-lg" />
        <div className="grid grid-cols-3 gap-8">
          <Skeleton className="col-span-2 h-96 rounded-lg" />
          <Skeleton className="h-96 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!candidate) return <div className="p-8">Candidate not found</div>;

  return (
    <PageTransition className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-start justify-between bg-card p-6 rounded-xl border shadow-sm">
        <div className="flex items-center gap-6">
          <Avatar className="w-20 h-20 border-4 border-background shadow-sm">
            <AvatarImage src={candidate.avatarUrl || undefined} />
            <AvatarFallback className="text-2xl bg-primary/10 text-primary">
              {candidate.firstName[0]}
              {candidate.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {candidate.firstName} {candidate.lastName}
            </h1>
            <div className="text-lg text-muted-foreground mt-1">
              {candidate.currentTitle || "No title"}{" "}
              {candidate.currentCompany ? `at ${candidate.currentCompany}` : ""}
            </div>

            <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
              {candidate.email && (
                <div className="flex items-center gap-1.5">
                  <Mail className="w-4 h-4" /> {candidate.email}
                </div>
              )}
              {candidate.phone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4" /> {candidate.phone}
                </div>
              )}
              {candidate.location && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> {candidate.location}
                </div>
              )}
              {candidate.linkedinUrl && (
                <a
                  href={candidate.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-blue-600 hover:underline"
                >
                  <Linkedin className="w-4 h-4" /> LinkedIn
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {candidate.archivedAt ? (
            <>
              <button
                onClick={handleRestore}
                disabled={restoreCandidate.isPending}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted flex items-center gap-1.5 disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />{" "}
                {restoreCandidate.isPending ? "Restoring..." : "Restore"}
              </button>
              <button
                onClick={() => setPermanentOpen(true)}
                className="px-3 py-2 border border-destructive/30 text-destructive rounded-md text-sm font-medium hover:bg-destructive/10 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Delete Permanently
              </button>
            </>
          ) : (
            <>
              <button
                onClick={openEdit}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Edit Profile
              </button>
              <button
                onClick={() => setDeleteOpen(true)}
                className="px-3 py-2 border border-destructive/30 text-destructive rounded-md text-sm font-medium hover:bg-destructive/10 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </>
          )}
        </div>
      </div>

      {candidate.archivedAt && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          <Archive className="w-4 h-4 flex-shrink-0" />
          <span>
            This candidate is archived
            {candidate.archivedAt
              ? ` (archived ${format(
                  new Date(candidate.archivedAt),
                  "MMM d, yyyy",
                )})`
              : ""}
            . They and their applications are hidden until restored.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Applications</CardTitle>
            </CardHeader>
            <CardContent>
              {candidate.applications?.length ? (
                <div className="space-y-4">
                  {candidate.applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 border rounded-lg hover:border-primary/50 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <a
                            href={`/applications/${app.id}`}
                            className="font-semibold text-lg hover:text-primary"
                          >
                            {app.jobTitle || `Job #${app.jobId}`}
                          </a>
                          <div className="text-sm text-muted-foreground">
                            Applied{" "}
                            {format(new Date(app.appliedAt), "MMM d, yyyy")} via{" "}
                            {app.source}
                          </div>
                        </div>
                        <div
                          className={`px-2.5 py-0.5 rounded text-xs font-medium capitalize border
                          ${
                            app.status === "active"
                              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-400"
                              : app.status === "hired"
                                ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:border-green-800 dark:text-green-400"
                                : app.status === "rejected"
                                  ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400"
                                  : "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
                          }
                        `}
                        >
                          {app.status}
                        </div>
                      </div>
                      {app.aiScore !== null && app.aiScore !== undefined && (
                        <div className="mt-3 flex items-center gap-2">
                          <div className="text-xs font-medium bg-primary/10 text-primary px-2 py-1 rounded">
                            AI Match Score: {app.aiScore}/100
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No applications found.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Documents</CardTitle>
              <button
                onClick={() => setUploadOpen(true)}
                className="text-xs font-medium text-primary hover:underline"
              >
                Add
              </button>
            </CardHeader>
            <CardContent>
              {candidate.resumes?.length ? (
                <div className="space-y-3">
                  {candidate.resumes.map((resume) => {
                    const hasParsed =
                      (resume.parsedSkills && resume.parsedSkills.length > 0) ||
                      (resume.parsedTitles && resume.parsedTitles.length > 0) ||
                      (resume.parsedEducation && resume.parsedEducation.length > 0) ||
                      resume.parsedYearsExperience != null;
                    const isParsing =
                      parseResume.isPending &&
                      parseResume.variables?.resumeId === resume.id;
                    return (
                      <div
                        key={resume.id}
                        className="p-3 border rounded-lg bg-muted/20 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => openViewer(resume)}
                            className="flex items-center gap-3 overflow-hidden text-left rounded-md -m-1 p-1 hover:bg-muted/60 transition-colors"
                            title="Open in viewer"
                          >
                            <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div
                                className="text-sm font-medium truncate"
                                title={resume.fileName}
                              >
                                {resume.fileName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                v{resume.version} •{" "}
                                {format(new Date(resume.createdAt), "MMM d")}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => openViewer(resume)}
                              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-primary hover:underline"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            {resume.fileUrl && (
                              <a
                                href={
                                  resume.fileUrl.startsWith("/objects/")
                                    ? `/api/storage${resume.fileUrl}`
                                    : resume.fileUrl
                                }
                                target="_blank"
                                rel="noreferrer"
                                title="Download"
                                className="p-2 text-muted-foreground hover:text-foreground"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </div>

                        {hasParsed && (
                          <div className="space-y-2 border-t pt-2">
                            {resume.parsedYearsExperience != null && (
                              <div className="flex items-center gap-1.5 text-xs">
                                <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
                                <span className="font-medium">
                                  {resume.parsedYearsExperience} yrs experience
                                </span>
                              </div>
                            )}
                            {resume.parsedTitles && resume.parsedTitles.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {resume.parsedTitles.map((t, i) => (
                                  <span
                                    key={i}
                                    className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                            {resume.parsedSkills && resume.parsedSkills.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {resume.parsedSkills.map((s, i) => (
                                  <span
                                    key={i}
                                    className="text-xs px-2 py-0.5 rounded-full bg-muted text-foreground border"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}
                            {resume.parsedEducation && resume.parsedEducation.length > 0 && (
                              <div className="space-y-0.5">
                                {resume.parsedEducation.map((e, i) => (
                                  <div
                                    key={i}
                                    className="flex items-start gap-1.5 text-xs text-muted-foreground"
                                  >
                                    <GraduationCap className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                                    <span>{e}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          onClick={() => handleParse(resume.id)}
                          disabled={parseResume.isPending}
                          className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-50"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {isParsing
                            ? "Parsing..."
                            : hasParsed
                              ? "Re-parse with AI"
                              : "Parse with AI"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  No documents yet.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-wider">
                  Candidate ID
                </div>
                <div className="text-sm font-mono">{candidate.id}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground font-medium mb-1 uppercase tracking-wider">
                  Added
                </div>
                <div className="text-sm flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />{" "}
                  {format(new Date(candidate.createdAt), "MMM d, yyyy")}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Archive {candidate.firstName} {candidate.lastName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This hides the candidate
              {candidate.applications?.length
                ? ` and their ${candidate.applications.length} application${
                    candidate.applications.length === 1 ? "" : "s"
                  }`
                : ""}{" "}
              from your active lists and pipeline. Nothing is destroyed — you can
              restore them anytime from the Archived view.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleteCandidate.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteCandidate.isPending ? "Archiving..." : "Archive Candidate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={permanentOpen} onOpenChange={setPermanentOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Permanently delete {candidate.firstName} {candidate.lastName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the candidate and everything linked to
              them
              {candidate.applications?.length
                ? `, including ${candidate.applications.length} application${
                    candidate.applications.length === 1 ? "" : "s"
                  } and any notes, interviews, feedback, and documents`
                : ", including any documents"}
              . This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handlePermanentDelete();
              }}
              disabled={permanentlyDeleteCandidate.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {permanentlyDeleteCandidate.isPending
                ? "Deleting..."
                : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-firstName">First Name</Label>
                <Input
                  id="edit-firstName"
                  value={editForm.firstName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, firstName: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-lastName">Last Name</Label>
                <Input
                  id="edit-lastName"
                  value={editForm.lastName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, lastName: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-phone">Phone</Label>
                <Input
                  id="edit-phone"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-title">Current Title</Label>
                <Input
                  id="edit-title"
                  value={editForm.currentTitle}
                  onChange={(e) =>
                    setEditForm({ ...editForm, currentTitle: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-company">Current Company</Label>
                <Input
                  id="edit-company"
                  value={editForm.currentCompany}
                  onChange={(e) =>
                    setEditForm({ ...editForm, currentCompany: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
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
              <div className="space-y-1.5">
                <Label htmlFor="edit-linkedin">LinkedIn URL</Label>
                <Input
                  id="edit-linkedin"
                  value={editForm.linkedinUrl}
                  onChange={(e) =>
                    setEditForm({ ...editForm, linkedinUrl: e.target.value })
                  }
                />
              </div>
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
                disabled={updateCandidate.isPending}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {updateCandidate.isPending ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          setUploadOpen(open);
          if (!open) setResumeFile(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="resume-file">Resume / Document File</Label>
              <label
                htmlFor="resume-file"
                className="flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-lg py-8 px-4 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/40 transition-colors"
              >
                <UploadCloud className="w-8 h-8 text-muted-foreground" />
                {resumeFile ? (
                  <span className="text-sm font-medium break-all">
                    {resumeFile.name}
                  </span>
                ) : (
                  <>
                    <span className="text-sm font-medium">
                      Click to choose a file
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PDF, DOCX, or TXT
                    </span>
                  </>
                )}
              </label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,.docx,.txt,.md,.markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
                className="sr-only"
                onChange={(e) => {
                  selectResumeFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Accepted formats: {ALLOWED_TYPES_LABEL}. Maximum size{" "}
              {MAX_UPLOAD_LABEL}. The file is stored securely and its text is
              extracted automatically for AI analysis. A new version is created
              each time you upload a document for this candidate.
            </p>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!resumeFile || isUploading || createResume.isPending}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {isUploading
                  ? "Uploading..."
                  : createResume.isPending
                    ? "Saving..."
                    : "Upload Document"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ResumeViewer
        resume={viewerResume}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
      />
    </PageTransition>
  );
}
