import React, { useState } from "react";
import { useParams, Link } from "wouter";
import { 
  useGetApplication, 
  getGetApplicationQueryKey,
  useListNotes,
  useListInterviews,
  useListFeedback,
  useListStages,
  useListEmails,
  useCreateNote,
  useCreateInterview,
  useCreateFeedback,
  useAnalyzeApplication,
  useUpdateApplication,
  useDraftEmail,
  useSummarizeFeedback,
  useSendEmail,
  getListNotesQueryKey,
  getListInterviewsQueryKey,
  getListFeedbackQueryKey,
  getListStagesQueryKey,
  getListEmailsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, formatDistanceToNow } from "date-fns";
import { Bot, MessageSquare, Calendar as CalendarIcon, ThumbsUp, ThumbsDown, HelpCircle, Send, Sparkles, Mail, FileText, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { useToast } from "@/hooks/use-toast";
import { PageTransition } from "@/lib/motion";

type StatusAction = "hired" | "rejected" | "withdrawn";

const STATUS_ACTION_COPY: Record<
  StatusAction,
  { label: string; title: string; description: string }
> = {
  hired: {
    label: "Mark as Hired",
    title: "Mark candidate as hired?",
    description:
      "This sets the application status to hired. You can still move the candidate between stages.",
  },
  rejected: {
    label: "Reject",
    title: "Reject this candidate?",
    description:
      "This sets the application status to rejected. The candidate will no longer be considered active.",
  },
  withdrawn: {
    label: "Mark as Withdrawn",
    title: "Mark application as withdrawn?",
    description:
      "This sets the application status to withdrawn, indicating the candidate is no longer pursuing the role.",
  },
};

export default function ApplicationDetail() {
  const { id: idStr } = useParams();
  const id = parseInt(idStr!, 10);
  const queryClient = useQueryClient();

  const [newNote, setNewNote] = useState("");

  const { data: application, isLoading: isAppLoading } = useGetApplication(
    id,
    { query: { enabled: !!id, queryKey: getGetApplicationQueryKey(id) } }
  );

  const { data: notes = [] } = useListNotes(
    id,
    { query: { enabled: !!id, queryKey: getListNotesQueryKey(id) } }
  );

  const { data: interviews = [] } = useListInterviews(
    id,
    { query: { enabled: !!id, queryKey: getListInterviewsQueryKey(id) } }
  );

  const { data: feedbacks = [] } = useListFeedback(
    id,
    { query: { enabled: !!id, queryKey: getListFeedbackQueryKey(id) } }
  );

  const { data: stages = [] } = useListStages(
    application?.jobId ?? 0,
    {
      query: {
        enabled: !!application?.jobId,
        queryKey: getListStagesQueryKey(application?.jobId ?? 0),
      },
    }
  );

  const {
    data: emails = [],
    isLoading: isEmailsLoading,
    isError: isEmailsError,
  } = useListEmails(
    id,
    { query: { enabled: !!id, queryKey: getListEmailsQueryKey(id) } }
  );

  const createNote = useCreateNote();
  const createInterview = useCreateInterview();
  const createFeedback = useCreateFeedback();
  const analyzeApplication = useAnalyzeApplication();
  const updateApplication = useUpdateApplication();
  const draftEmail = useDraftEmail();
  const summarizeFeedback = useSummarizeFeedback();
  const sendEmail = useSendEmail();
  const { toast } = useToast();

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [stageDialogOpen, setStageDialogOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState("");
  const [statusConfirm, setStatusConfirm] = useState<StatusAction | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ subject: "", body: "" });
  const [emailDraft, setEmailDraft] = useState<{ subject: string; body: string } | null>(null);
  const [feedbackSummary, setFeedbackSummary] = useState<{
    summary: string;
    consensus: string;
    themes: string[];
    disagreements: string[];
  } | null>(null);

  const [interviewForm, setInterviewForm] = useState({
    scheduledAt: "",
    type: "video",
    interviewerName: "",
    location: "",
    notes: "",
  });
  const [feedbackForm, setFeedbackForm] = useState({
    recommendation: "hire",
    rating: "4",
    comment: "",
  });

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    
    createNote.mutate({
      applicationId: id,
      data: { body: newNote }
    }, {
      onSuccess: () => {
        setNewNote("");
        queryClient.invalidateQueries({ queryKey: getListNotesQueryKey(id) });
      }
    });
  };

  const handleScheduleInterview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewForm.scheduledAt) return;
    createInterview.mutate(
      {
        applicationId: id,
        data: {
          scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
          type: interviewForm.type,
          interviewerName: interviewForm.interviewerName || undefined,
          location: interviewForm.location || undefined,
          notes: interviewForm.notes || undefined,
        },
      },
      {
        onSuccess: () => {
          setInterviewForm({
            scheduledAt: "",
            type: "video",
            interviewerName: "",
            location: "",
            notes: "",
          });
          setScheduleOpen(false);
          queryClient.invalidateQueries({
            queryKey: getListInterviewsQueryKey(id),
          });
          toast({ title: "Interview scheduled." });
        },
        onError: () =>
          toast({
            title: "Failed to schedule interview.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleMoveStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStageId) return;
    updateApplication.mutate(
      {
        applicationId: id,
        data: { stageId: parseInt(selectedStageId, 10) },
      },
      {
        onSuccess: () => {
          setStageDialogOpen(false);
          queryClient.invalidateQueries({
            queryKey: getGetApplicationQueryKey(id),
          });
          toast({ title: "Stage updated." });
        },
        onError: () =>
          toast({
            title: "Failed to move stage.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleStatusChange = (status: StatusAction) => {
    updateApplication.mutate(
      {
        applicationId: id,
        data: { status },
      },
      {
        onSuccess: () => {
          setStatusConfirm(null);
          queryClient.invalidateQueries({
            queryKey: getGetApplicationQueryKey(id),
          });
          toast({ title: `Application marked as ${status}.` });
        },
        onError: () => {
          setStatusConfirm(null);
          toast({
            title: "Failed to update status.",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    createFeedback.mutate(
      {
        applicationId: id,
        data: {
          recommendation: feedbackForm.recommendation,
          rating: feedbackForm.rating ? parseInt(feedbackForm.rating, 10) : undefined,
          comment: feedbackForm.comment || undefined,
        },
      },
      {
        onSuccess: () => {
          setFeedbackForm({ recommendation: "hire", rating: "4", comment: "" });
          queryClient.invalidateQueries({
            queryKey: getListFeedbackQueryKey(id),
          });
          toast({ title: "Feedback submitted." });
        },
        onError: () =>
          toast({
            title: "Failed to submit feedback.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleOpenEmail = () => {
    const candidateName = application?.candidate?.firstName || "there";
    const jobTitle = application?.job?.title;
    setEmailForm({
      subject: jobTitle ? `Your application for ${jobTitle}` : "",
      body: `Hi ${candidateName},\n\n`,
    });
    setEmailOpen(true);
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.subject.trim() || !emailForm.body.trim()) return;
    sendEmail.mutate(
      {
        applicationId: id,
        data: { subject: emailForm.subject, body: emailForm.body },
      },
      {
        onSuccess: (email) => {
          setEmailForm({ subject: "", body: "" });
          setEmailOpen(false);
          queryClient.invalidateQueries({
            queryKey: getListEmailsQueryKey(id),
          });
          if (email.status === "failed") {
            toast({
              title: "Email could not be delivered.",
              description: email.error ?? undefined,
              variant: "destructive",
            });
          } else {
            toast({ title: "Email sent." });
          }
        },
        onError: () =>
          toast({
            title: "Failed to send email.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleAnalyze = () => {
    analyzeApplication.mutate(
      { applicationId: id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetApplicationQueryKey(id),
          });
          toast({ title: "AI analysis complete." });
        },
        onError: () =>
          toast({
            title: "AI analysis failed.",
            variant: "destructive",
          }),
      },
    );
  };

  const handleDraftEmail = (kind: "outreach" | "status_change") => {
    draftEmail.mutate(
      { applicationId: id, data: { kind } },
      {
        onSuccess: (data) => {
          setEmailDraft({ subject: data.subject, body: data.body });
          toast({ title: "Draft ready. Review before sending." });
        },
        onError: () =>
          toast({ title: "AI drafting failed.", variant: "destructive" }),
      },
    );
  };

  const handleSendDraft = () => {
    if (!emailDraft) return;
    sendEmail.mutate(
      { applicationId: id, data: { subject: emailDraft.subject, body: emailDraft.body } },
      {
        onSuccess: () => {
          setEmailDraft(null);
          queryClient.invalidateQueries({ queryKey: getListEmailsQueryKey(id) });
          toast({ title: "Email sent." });
        },
        onError: () =>
          toast({ title: "Failed to send email.", variant: "destructive" }),
      },
    );
  };

  const handleSummarizeFeedback = () => {
    summarizeFeedback.mutate(
      { applicationId: id },
      {
        onSuccess: (data) => {
          setFeedbackSummary(data);
          toast({ title: "Feedback summarized." });
        },
        onError: () =>
          toast({
            title: "Could not summarize feedback.",
            variant: "destructive",
          }),
      },
    );
  };

  if (isAppLoading) return <div className="p-8 animate-pulse"><div className="h-32 bg-muted rounded-lg"></div></div>;
  if (!application) return <div className="p-8">Application not found</div>;

  return (
    <PageTransition className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-card p-6 rounded-xl border shadow-sm gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="w-16 h-16 border-2 border-background shadow-sm">
            <AvatarImage src={application.candidate?.avatarUrl || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary font-medium text-lg">
              {application.candidate?.firstName?.[0]}{application.candidate?.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              <Link href={`/candidates/${application.candidateId}`} className="hover:underline hover:text-primary">
                {application.candidate?.firstName} {application.candidate?.lastName}
              </Link>
            </h1>
            <div className="text-muted-foreground mt-1">
              Applying for <Link href={`/jobs/${application.jobId}`} className="font-medium text-foreground hover:underline">{application.job?.title}</Link>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Stage:</span>
            <span className="px-3 py-1 bg-muted rounded-full text-sm font-medium">{application.stage?.name || 'Unknown Stage'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Status:</span>
            <span className={`px-2.5 py-0.5 rounded text-xs font-medium capitalize border
              ${application.status === 'active' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                application.status === 'hired' ? 'bg-green-50 text-green-700 border-green-200' : 
                application.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 
                'bg-gray-50 text-gray-700 border-gray-200'}
            `}>
              {application.status}
            </span>
          </div>
          {application.screeningFlag && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">AI Screening:</span>
              <ScreeningBadge flag={application.screeningFlag} />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* AI Summary */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Bot className="w-5 h-5" /> AI Analysis
                {application.aiScore != null && (
                  <span className="ml-auto text-sm bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                    Match Score: {application.aiScore}/100
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed">
                {application.aiSummary ||
                  "No analysis yet. Run AI analysis to score this candidate against the job requirements."}
              </p>

              {application.aiBreakdown && (
                <div className="space-y-4 rounded-lg border border-primary/20 bg-background/60 p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <ScoreBar label="Skills Match" value={application.aiBreakdown.skillsMatch} />
                    <ScoreBar label="Experience Match" value={application.aiBreakdown.experienceMatch} />
                  </div>
                  {application.aiBreakdown.strengths.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-green-700 mb-1.5">Strengths</div>
                      <ul className="space-y-1">
                        {application.aiBreakdown.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {application.aiBreakdown.gaps.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-amber-700 mb-1.5">Gaps</div>
                      <ul className="space-y-1">
                        {application.aiBreakdown.gaps.map((g, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                            <span>{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">Recommendation:</span>
                    <span className="text-sm font-semibold capitalize">
                      {application.aiBreakdown.recommendation.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={analyzeApplication.isPending}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 hover:opacity-90"
              >
                <Sparkles className="w-4 h-4" />
                {analyzeApplication.isPending
                  ? "Analyzing..."
                  : application.aiSummary
                    ? "Re-run Analysis"
                    : "Analyze with AI"}
              </button>
            </CardContent>
          </Card>

          <Tabs defaultValue="notes" className="w-full">
            <TabsList className="w-full justify-start border-b rounded-none p-0 h-auto bg-transparent">
              <TabsTrigger value="notes" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Notes ({notes.length})</TabsTrigger>
              <TabsTrigger value="feedback" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Feedback ({feedbacks.length})</TabsTrigger>
              <TabsTrigger value="interviews" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Interviews ({interviews.length})</TabsTrigger>
              <TabsTrigger value="emails" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Emails ({emails.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="notes" className="pt-6 space-y-6">
              <div className="flex gap-4">
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">ME</AvatarFallback>
                </Avatar>
                <form onSubmit={handleAddNote} className="flex-1 space-y-2">
                  <textarea 
                    value={newNote}
                    onChange={e => setNewNote(e.target.value)}
                    placeholder="Add a note about this candidate..."
                    className="w-full min-h-[100px] p-3 rounded-lg border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none text-sm"
                  />
                  <div className="flex justify-end">
                    <button 
                      type="submit" 
                      disabled={createNote.isPending || !newNote.trim()}
                      className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 hover:opacity-90"
                    >
                      <Send className="w-4 h-4" /> {createNote.isPending ? "Posting..." : "Post Note"}
                    </button>
                  </div>
                </form>
              </div>

              <div className="space-y-4">
                {notes.map(note => (
                  <div key={note.id} className="flex gap-4 p-4 rounded-lg bg-muted/30 border border-border/50">
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarImage src={note.authorImageUrl || undefined} />
                      <AvatarFallback className="text-xs">{note.authorName?.[0] || 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{note.authorName || 'Unknown User'}</span>
                        <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(note.createdAt), { addSuffix: true })}</span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{note.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="feedback" className="pt-6 space-y-6">
              {(feedbacks.length > 0 || interviews.length > 0) && (
                <Card className="border-primary/20 bg-primary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2 text-primary">
                      <Bot className="w-4 h-4" /> Feedback Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {feedbackSummary ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Consensus:</span>
                          <span className="text-sm font-semibold capitalize">
                            {feedbackSummary.consensus.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed">{feedbackSummary.summary}</p>
                        {feedbackSummary.themes.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold mb-1">Common themes</div>
                            <ul className="list-disc list-inside text-sm space-y-0.5">
                              {feedbackSummary.themes.map((t, i) => (
                                <li key={i}>{t}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {feedbackSummary.disagreements.length > 0 && (
                          <div>
                            <div className="text-xs font-semibold text-amber-700 mb-1">Disagreements</div>
                            <ul className="list-disc list-inside text-sm space-y-0.5">
                              {feedbackSummary.disagreements.map((d, i) => (
                                <li key={i}>{d}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Synthesize all feedback and interview notes into consensus, themes, and disagreements.
                      </p>
                    )}
                    <button
                      onClick={handleSummarizeFeedback}
                      disabled={summarizeFeedback.isPending}
                      className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 hover:opacity-90"
                    >
                      <Sparkles className="w-4 h-4" />
                      {summarizeFeedback.isPending
                        ? "Summarizing..."
                        : feedbackSummary
                          ? "Refresh Summary"
                          : "Summarize with AI"}
                    </button>
                  </CardContent>
                </Card>
              )}

              <form
                onSubmit={handleSubmitFeedback}
                className="space-y-4 p-4 rounded-lg border bg-muted/20"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Recommendation</Label>
                    <Select
                      value={feedbackForm.recommendation}
                      onValueChange={(v) =>
                        setFeedbackForm({ ...feedbackForm, recommendation: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hire">Hire</SelectItem>
                        <SelectItem value="maybe">Maybe</SelectItem>
                        <SelectItem value="no_hire">No Hire</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Rating</Label>
                    <Select
                      value={feedbackForm.rating}
                      onValueChange={(v) =>
                        setFeedbackForm({ ...feedbackForm, rating: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n} / 5
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fb-comment">Comment</Label>
                  <textarea
                    id="fb-comment"
                    value={feedbackForm.comment}
                    onChange={(e) =>
                      setFeedbackForm({ ...feedbackForm, comment: e.target.value })
                    }
                    placeholder="Share your assessment of this candidate..."
                    className="w-full min-h-[80px] p-3 rounded-lg border bg-background outline-none text-sm resize-none"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={createFeedback.isPending}
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
                  >
                    {createFeedback.isPending ? "Submitting..." : "Submit Feedback"}
                  </button>
                </div>
              </form>

              {feedbacks.length ? (
                <div className="space-y-4">
                  {feedbacks.map(fb => (
                    <Card key={fb.id} className="overflow-hidden">
                      <div className={`h-1 w-full ${
                        fb.recommendation === 'hire' ? 'bg-green-500' : 
                        fb.recommendation === 'no_hire' ? 'bg-red-500' : 'bg-yellow-500'
                      }`} />
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Avatar className="w-6 h-6">
                              <AvatarImage src={fb.authorImageUrl || undefined} />
                              <AvatarFallback className="text-[10px]">{fb.authorName?.[0] || 'U'}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium">{fb.authorName || 'Unknown User'}</span>
                            <span className="text-xs text-muted-foreground mx-1">•</span>
                            <span className="text-xs text-muted-foreground">{format(new Date(fb.createdAt), "MMM d")}</span>
                          </div>
                          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold capitalize
                            ${fb.recommendation === 'hire' ? 'bg-green-100 text-green-700' : 
                              fb.recommendation === 'no_hire' ? 'bg-red-100 text-red-700' : 
                              'bg-yellow-100 text-yellow-800'}
                          `}>
                            {fb.recommendation === 'hire' ? <ThumbsUp className="w-3.5 h-3.5" /> : 
                             fb.recommendation === 'no_hire' ? <ThumbsDown className="w-3.5 h-3.5" /> : 
                             <HelpCircle className="w-3.5 h-3.5" />}
                            {fb.recommendation.replace('_', ' ')}
                          </div>
                        </div>
                        {fb.comment && <p className="text-sm">{fb.comment}</p>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">No feedback recorded yet.</div>
              )}
            </TabsContent>

            <TabsContent value="interviews" className="pt-6 space-y-6">
              <form
                onSubmit={handleScheduleInterview}
                className="space-y-4 p-4 rounded-lg border bg-muted/20"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="iv-when">Date &amp; Time</Label>
                    <Input
                      id="iv-when"
                      type="datetime-local"
                      value={interviewForm.scheduledAt}
                      onChange={(e) =>
                        setInterviewForm({
                          ...interviewForm,
                          scheduledAt: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Type</Label>
                    <Select
                      value={interviewForm.type}
                      onValueChange={(v) =>
                        setInterviewForm({ ...interviewForm, type: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="phone">Phone Screen</SelectItem>
                        <SelectItem value="video">Video</SelectItem>
                        <SelectItem value="technical">Technical</SelectItem>
                        <SelectItem value="onsite">Onsite</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="iv-interviewer">Interviewer</Label>
                    <Input
                      id="iv-interviewer"
                      value={interviewForm.interviewerName}
                      onChange={(e) =>
                        setInterviewForm({
                          ...interviewForm,
                          interviewerName: e.target.value,
                        })
                      }
                      placeholder="Name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="iv-location">Location / Link</Label>
                    <Input
                      id="iv-location"
                      value={interviewForm.location}
                      onChange={(e) =>
                        setInterviewForm({
                          ...interviewForm,
                          location: e.target.value,
                        })
                      }
                      placeholder="Video call or office"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={createInterview.isPending}
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
                  >
                    {createInterview.isPending
                      ? "Scheduling..."
                      : "Schedule Interview"}
                  </button>
                </div>
              </form>

              {interviews.length ? (
                <div className="space-y-4">
                  {interviews.map(interview => (
                    <Card key={interview.id}>
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                            <CalendarIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm capitalize">{interview.type} Interview</h4>
                            <div className="text-sm text-muted-foreground mt-0.5">
                              {format(new Date(interview.scheduledAt), "EEEE, MMM d 'at' h:mm a")}
                            </div>
                            {interview.interviewerName && (
                              <div className="text-xs mt-1">with {interview.interviewerName}</div>
                            )}
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded capitalize ${
                          interview.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                          interview.status === 'completed' ? 'bg-green-100 text-green-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {interview.status}
                        </span>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">No interviews scheduled.</div>
              )}
            </TabsContent>

            <TabsContent value="emails" className="pt-6 space-y-6">
              <div className="flex justify-end">
                <button
                  onClick={handleOpenEmail}
                  className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90"
                >
                  <Mail className="w-4 h-4" /> Compose Email
                </button>
              </div>

              {isEmailsLoading ? (
                <div className="space-y-3">
                  <div className="h-20 bg-muted rounded-lg animate-pulse" />
                  <div className="h-20 bg-muted rounded-lg animate-pulse" />
                </div>
              ) : isEmailsError ? (
                <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">
                  Failed to load emails. Please try again.
                </div>
              ) : emails.length ? (
                <div className="space-y-4">
                  {emails.map((email) => (
                    <Card key={email.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                              <Mail className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-sm truncate">{email.subject}</h4>
                              {email.toEmail && (
                                <div className="text-xs text-muted-foreground truncate">To: {email.toEmail}</div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className={`text-xs px-2 py-0.5 rounded capitalize ${
                              email.status === 'failed' ? 'bg-red-100 text-red-700' :
                              email.status === 'queued' ? 'bg-amber-100 text-amber-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {email.status}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded capitalize ${
                              email.type === 'manual' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                            }`}>
                              {email.type.replace('_', ' ')}
                            </span>
                            <span className="text-xs text-muted-foreground">{format(new Date(email.createdAt), "MMM d")}</span>
                          </div>
                        </div>
                        {email.status === 'failed' && email.error && (
                          <p className="text-xs text-red-600 mb-2">Delivery failed: {email.error}</p>
                        )}
                        <p className="text-sm whitespace-pre-wrap text-muted-foreground">{email.body}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">No emails sent yet.</div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground font-medium mb-1">Applied On</div>
                <div className="text-sm">{format(new Date(application.appliedAt), "MMMM d, yyyy")}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground font-medium mb-1">Source</div>
                <div className="text-sm capitalize">{application.source}</div>
              </div>
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setScheduleOpen(true)}
              className="bg-background border shadow-sm rounded-md py-2 text-sm font-medium hover:bg-muted transition-colors"
            >
              Schedule
            </button>
            <button
              onClick={handleOpenEmail}
              className="bg-background border shadow-sm rounded-md py-2 text-sm font-medium hover:bg-muted transition-colors"
            >
              Email
            </button>
            <button
              onClick={() => {
                setSelectedStageId(String(application.stageId));
                setStageDialogOpen(true);
              }}
              className="col-span-2 bg-primary text-primary-foreground rounded-md py-2 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Move Stage
            </button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2">
              <button
                onClick={() => setStatusConfirm("hired")}
                disabled={application.status === "hired" || updateApplication.isPending}
                className="rounded-md py-2 text-sm font-medium border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 transition-colors disabled:opacity-50"
              >
                {STATUS_ACTION_COPY.hired.label}
              </button>
              <button
                onClick={() => setStatusConfirm("rejected")}
                disabled={application.status === "rejected" || updateApplication.isPending}
                className="rounded-md py-2 text-sm font-medium border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-50"
              >
                {STATUS_ACTION_COPY.rejected.label}
              </button>
              <button
                onClick={() => setStatusConfirm("withdrawn")}
                disabled={application.status === "withdrawn" || updateApplication.isPending}
                className="rounded-md py-2 text-sm font-medium border bg-background hover:bg-muted transition-colors disabled:opacity-50"
              >
                {STATUS_ACTION_COPY.withdrawn.label}
              </button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Mail className="w-4 h-4" /> AI Email Draft
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleDraftEmail("outreach")}
                  disabled={draftEmail.isPending}
                  className="flex items-center justify-center gap-1.5 bg-background border shadow-sm rounded-md py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Outreach
                </button>
                <button
                  onClick={() => handleDraftEmail("status_change")}
                  disabled={draftEmail.isPending}
                  className="flex items-center justify-center gap-1.5 bg-background border shadow-sm rounded-md py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Status Update
                </button>
              </div>
              {draftEmail.isPending && (
                <p className="text-xs text-muted-foreground">Drafting email...</p>
              )}
              {emailDraft && (
                <div className="space-y-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="draft-subject" className="text-xs">Subject</Label>
                    <Input
                      id="draft-subject"
                      value={emailDraft.subject}
                      onChange={(e) =>
                        setEmailDraft({ ...emailDraft, subject: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="draft-body" className="text-xs">Body</Label>
                    <textarea
                      id="draft-body"
                      value={emailDraft.body}
                      onChange={(e) =>
                        setEmailDraft({ ...emailDraft, body: e.target.value })
                      }
                      className="w-full min-h-[160px] p-3 rounded-lg border bg-background outline-none text-sm resize-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleSendDraft}
                      disabled={sendEmail.isPending || !emailDraft.subject.trim() || !emailDraft.body.trim()}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-primary-foreground rounded-md py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" /> {sendEmail.isPending ? "Sending..." : "Send"}
                    </button>
                    <button
                      onClick={() => setEmailDraft(null)}
                      className="px-3 bg-background border rounded-md py-2 text-sm font-medium hover:bg-muted"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Move Stage dialog */}
      <Dialog open={stageDialogOpen} onOpenChange={setStageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move to Stage</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleMoveStage} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pipeline Stage</Label>
              <Select value={selectedStageId} onValueChange={setSelectedStageId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a stage" />
                </SelectTrigger>
                <SelectContent>
                  {stages.map((stage) => (
                    <SelectItem key={stage.id} value={String(stage.id)}>
                      {stage.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setStageDialogOpen(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  updateApplication.isPending ||
                  !selectedStageId ||
                  selectedStageId === String(application.stageId)
                }
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {updateApplication.isPending ? "Moving..." : "Move Stage"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Schedule interview dialog */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Interview</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleScheduleInterview} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="schedule-when">Date &amp; Time</Label>
              <Input
                id="schedule-when"
                type="datetime-local"
                value={interviewForm.scheduledAt}
                onChange={(e) =>
                  setInterviewForm({
                    ...interviewForm,
                    scheduledAt: e.target.value,
                  })
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={interviewForm.type}
                onValueChange={(v) =>
                  setInterviewForm({ ...interviewForm, type: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="phone">Phone Screen</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="onsite">Onsite</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="schedule-interviewer">Interviewer</Label>
              <Input
                id="schedule-interviewer"
                value={interviewForm.interviewerName}
                onChange={(e) =>
                  setInterviewForm({
                    ...interviewForm,
                    interviewerName: e.target.value,
                  })
                }
                placeholder="Name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="schedule-location">Location / Link</Label>
              <Input
                id="schedule-location"
                value={interviewForm.location}
                onChange={(e) =>
                  setInterviewForm({
                    ...interviewForm,
                    location: e.target.value,
                  })
                }
                placeholder="Video call or office"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createInterview.isPending || !interviewForm.scheduledAt}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
              >
                {createInterview.isPending ? "Scheduling..." : "Schedule Interview"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Email composer dialog */}
      <Dialog open={emailOpen} onOpenChange={setEmailOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Email Candidate</DialogTitle>
          </DialogHeader>
          {application.candidate?.email ? (
            <form onSubmit={handleSendEmail} className="space-y-4">
              <div className="space-y-1.5">
                <Label>To</Label>
                <Input value={application.candidate.email} disabled readOnly />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email-subject">Subject</Label>
                <Input
                  id="email-subject"
                  value={emailForm.subject}
                  onChange={(e) =>
                    setEmailForm({ ...emailForm, subject: e.target.value })
                  }
                  placeholder="Subject"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email-body">Message</Label>
                <textarea
                  id="email-body"
                  value={emailForm.body}
                  onChange={(e) =>
                    setEmailForm({ ...emailForm, body: e.target.value })
                  }
                  placeholder="Write your message..."
                  className="w-full min-h-[160px] p-3 rounded-lg border bg-background outline-none text-sm resize-none"
                  required
                />
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setEmailOpen(false)}
                  className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    sendEmail.isPending ||
                    !emailForm.subject.trim() ||
                    !emailForm.body.trim()
                  }
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
                >
                  {sendEmail.isPending ? "Sending..." : "Send Email"}
                </button>
              </DialogFooter>
            </form>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                This candidate has no email address on file. Add an email to
                their profile before sending a message.
              </p>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setEmailOpen(false)}
                  className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
                >
                  Close
                </button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Status change confirmation */}
      <AlertDialog
        open={statusConfirm !== null}
        onOpenChange={(open) => {
          if (!open) setStatusConfirm(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusConfirm ? STATUS_ACTION_COPY[statusConfirm].title : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusConfirm
                ? STATUS_ACTION_COPY[statusConfirm].description
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (statusConfirm) handleStatusChange(statusConfirm);
              }}
              disabled={updateApplication.isPending}
            >
              {updateApplication.isPending ? "Updating..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageTransition>
  );
}

function ScreeningBadge({ flag }: { flag: string }) {
  const config: Record<string, { label: string; className: string; Icon: typeof CheckCircle2 }> = {
    recommended: {
      label: "Recommended",
      className: "bg-green-100 text-green-700 border-green-200",
      Icon: CheckCircle2,
    },
    review: {
      label: "Review",
      className: "bg-amber-100 text-amber-800 border-amber-200",
      Icon: AlertTriangle,
    },
    unlikely: {
      label: "Unlikely",
      className: "bg-red-100 text-red-700 border-red-200",
      Icon: XCircle,
    },
  };
  const c = config[flag] ?? {
    label: flag,
    className: "bg-gray-100 text-gray-700 border-gray-200",
    Icon: FileText,
  };
  const { Icon } = c;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${c.className}`}>
      <Icon className="w-3.5 h-3.5" />
      {c.label}
    </span>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-xs font-semibold">{value}/100</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full bg-primary rounded-full"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}
