import React, { useState } from "react";
import { useParams } from "wouter";
import { 
  useGetApplication, 
  getGetApplicationQueryKey,
  useListNotes,
  useListInterviews,
  useListFeedback,
  useCreateNote,
  getListNotesQueryKey,
  getListInterviewsQueryKey,
  getListFeedbackQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, formatDistanceToNow } from "date-fns";
import { Bot, MessageSquare, Calendar as CalendarIcon, ThumbsUp, ThumbsDown, HelpCircle, Send } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const createNote = useCreateNote();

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

  if (isAppLoading) return <div className="p-8 animate-pulse"><div className="h-32 bg-muted rounded-lg"></div></div>;
  if (!application) return <div className="p-8">Application not found</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-card p-6 rounded-lg border shadow-sm gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="w-16 h-16 border-2 border-background shadow-sm">
            <AvatarImage src={application.candidate?.avatarUrl || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary font-medium text-lg">
              {application.candidate?.firstName?.[0]}{application.candidate?.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              <a href={`/candidates/${application.candidateId}`} className="hover:underline hover:text-primary">
                {application.candidate?.firstName} {application.candidate?.lastName}
              </a>
            </h1>
            <div className="text-muted-foreground mt-1">
              Applying for <a href={`/jobs/${application.jobId}`} className="font-medium text-foreground hover:underline">{application.job?.title}</a>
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
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* AI Summary */}
          {(application.aiSummary || application.aiScore) && (
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2 text-primary">
                  <Bot className="w-5 h-5" /> AI Analysis
                  {application.aiScore && (
                    <span className="ml-auto text-sm bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                      Match Score: {application.aiScore}/100
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{application.aiSummary || "No summary generated."}</p>
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="notes" className="w-full">
            <TabsList className="w-full justify-start border-b rounded-none p-0 h-auto bg-transparent">
              <TabsTrigger value="notes" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Notes ({notes.length})</TabsTrigger>
              <TabsTrigger value="feedback" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Feedback ({feedbacks.length})</TabsTrigger>
              <TabsTrigger value="interviews" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Interviews ({interviews.length})</TabsTrigger>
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

            <TabsContent value="feedback" className="pt-6">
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

            <TabsContent value="interviews" className="pt-6">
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
            <button className="bg-background border shadow-sm rounded-md py-2 text-sm font-medium hover:bg-muted transition-colors">
              Schedule
            </button>
            <button className="bg-background border shadow-sm rounded-md py-2 text-sm font-medium hover:bg-muted transition-colors">
              Email
            </button>
            <button className="col-span-2 bg-primary text-primary-foreground rounded-md py-2 text-sm font-medium hover:opacity-90 transition-opacity">
              Move Stage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
