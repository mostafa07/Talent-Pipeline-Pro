import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetApplicationQueryKey,
  getGetCandidateQueryKey,
  getListEmailsQueryKey,
  getListFeedbackQueryKey,
  getListInterviewsQueryKey,
  getListJobApplicationsQueryKey,
  getListNotesQueryKey,
  getListStagesQueryKey,
  useAnalyzeApplication,
  useCreateFeedback,
  useCreateInterview,
  useCreateNote,
  useDraftEmail,
  useGetApplication,
  useGetCandidate,
  useListEmails,
  useListFeedback,
  useListInterviews,
  useListNotes,
  useListStages,
  useSendEmail,
  useSummarizeFeedback,
  useUpdateApplication,
  type EmailMessage,
  type Feedback,
  type FeedbackSummary,
  type Interview,
  type Note,
  type Resume,
  type Stage,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ResumeViewer } from "@/components/ResumeViewer";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  appStatusTone,
  formatDate,
  recommendationTone,
  relativeTime,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { getApiBaseUrl } from "@/lib/auth";

const RECOMMENDATIONS = ["hire", "maybe", "no_hire"] as const;
type Recommendation = (typeof RECOMMENDATIONS)[number];

const RATINGS = [1, 2, 3, 4, 5] as const;
const INTERVIEW_TYPES = ["phone", "video", "technical", "onsite"] as const;
type InterviewType = (typeof INTERVIEW_TYPES)[number];

const STATUS_ACTIONS = [
  { value: "hired", label: "Mark hired", confirm: "Mark this candidate as hired?" },
  { value: "rejected", label: "Reject", confirm: "Reject this candidate?" },
  { value: "withdrawn", label: "Withdrawn", confirm: "Mark this application as withdrawn?" },
] as const;

function interviewStatusTone(status?: string | null) {
  if (status === "completed") return "success" as const;
  if (status === "cancelled") return "muted" as const;
  return "info" as const;
}

export default function ApplicationDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const applicationId = Number(id);

  const appQuery = useGetApplication(applicationId);
  const app = appQuery.data;
  const jobId = app?.jobId ?? 0;

  const stagesQuery = useListStages(jobId, {
    query: { enabled: !!jobId, queryKey: getListStagesQueryKey(jobId) },
  });
  const notesQuery = useListNotes(applicationId);
  const feedbackQuery = useListFeedback(applicationId);
  const interviewsQuery = useListInterviews(applicationId);
  const emailsQuery = useListEmails(applicationId);

  const candidateId = app?.candidateId ?? 0;
  const candidateQuery = useGetCandidate(candidateId, {
    query: { enabled: !!candidateId, queryKey: getGetCandidateQueryKey(candidateId) },
  });
  const resumes: Resume[] = candidateQuery.data?.resumes ?? [];

  const stages: Stage[] = [...(stagesQuery.data ?? [])].sort((a, b) => a.position - b.position);
  const notes: Note[] = notesQuery.data ?? [];
  const feedback: Feedback[] = feedbackQuery.data ?? [];
  const interviews: Interview[] = [...(interviewsQuery.data ?? [])].sort(
    (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
  );
  const emails: EmailMessage[] = emailsQuery.data ?? [];

  const [noteText, setNoteText] = useState("");
  const [recommendation, setRecommendation] = useState<Recommendation>("hire");
  const [rating, setRating] = useState(4);
  const [comment, setComment] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [feedbackSummary, setFeedbackSummary] = useState<FeedbackSummary | null>(null);
  const [emailDraft, setEmailDraft] = useState<{ subject: string; body: string } | null>(null);
  const [viewerResume, setViewerResume] = useState<Resume | null>(null);

  function openResumeExternally(fileUrl: string) {
    const url = fileUrl.startsWith("/objects/")
      ? `${getApiBaseUrl()}/api/storage${fileUrl}`
      : fileUrl;
    Linking.openURL(url);
  }

  const updateApp = useUpdateApplication();
  const createNote = useCreateNote();
  const createFeedback = useCreateFeedback();
  const createInterview = useCreateInterview();
  const sendEmail = useSendEmail();
  const analyze = useAnalyzeApplication();
  const summarizeFeedback = useSummarizeFeedback();
  const draftEmail = useDraftEmail();

  function invalidate(keys: Array<readonly unknown[]>) {
    keys.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
  }

  function moveStage(stageId: number) {
    if (!app || stageId === app.stageId) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateApp.mutate(
      { applicationId, data: { stageId } },
      {
        onSuccess: () =>
          invalidate([
            getGetApplicationQueryKey(applicationId),
            getListJobApplicationsQueryKey(jobId),
          ]),
      },
    );
  }

  function submitNote() {
    const body = noteText.trim();
    if (!body) return;
    createNote.mutate(
      { applicationId, data: { body } },
      {
        onSuccess: () => {
          setNoteText("");
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          invalidate([getListNotesQueryKey(applicationId)]);
        },
      },
    );
  }

  function submitFeedback() {
    createFeedback.mutate(
      {
        applicationId,
        data: { recommendation, rating, comment: comment.trim() || undefined },
      },
      {
        onSuccess: () => {
          setComment("");
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          invalidate([getListFeedbackQueryKey(applicationId)]);
        },
      },
    );
  }

  function changeStatus(status: string, confirm: string) {
    if (app?.status === status) return;
    Alert.alert("Update status", confirm, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Confirm",
        onPress: () =>
          updateApp.mutate(
            { applicationId, data: { status } },
            {
              onSuccess: () => {
                if (Platform.OS !== "web")
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                invalidate([
                  getGetApplicationQueryKey(applicationId),
                  getListJobApplicationsQueryKey(jobId),
                  getListEmailsQueryKey(applicationId),
                ]);
              },
            },
          ),
      },
    ]);
  }

  function scheduleInterview(data: {
    scheduledAt: string;
    type: InterviewType;
    interviewerName?: string;
    location?: string;
    notes?: string;
  }) {
    createInterview.mutate(
      { applicationId, data },
      {
        onSuccess: () => {
          if (Platform.OS !== "web")
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setScheduleOpen(false);
          invalidate([getListInterviewsQueryKey(applicationId)]);
        },
      },
    );
  }

  function submitEmail(subject: string, body: string) {
    sendEmail.mutate(
      { applicationId, data: { subject, body } },
      {
        onSuccess: (email) => {
          if (Platform.OS !== "web")
            Haptics.notificationAsync(
              email.status === "failed"
                ? Haptics.NotificationFeedbackType.Error
                : Haptics.NotificationFeedbackType.Success,
            );
          setEmailOpen(false);
          invalidate([getListEmailsQueryKey(applicationId)]);
          if (email.status === "failed") {
            Alert.alert(
              "Email could not be delivered",
              email.error ?? "The email provider rejected the message.",
            );
          }
        },
      },
    );
  }

  function runAnalysis(force = false) {
    if (analyze.isPending) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    analyze.mutate(
      { applicationId, data: { force } },
      { onSuccess: () => invalidate([getGetApplicationQueryKey(applicationId)]) },
    );
  }

  function summarize() {
    if (summarizeFeedback.isPending) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    summarizeFeedback.mutate(
      { applicationId },
      { onSuccess: (data) => setFeedbackSummary(data) },
    );
  }

  function handleDraftEmail(kind: "outreach" | "status_change") {
    if (draftEmail.isPending) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    draftEmail.mutate(
      { applicationId, data: { kind } },
      {
        onSuccess: (data) => {
          setEmailDraft({ subject: data.subject, body: data.body });
          setEmailOpen(true);
        },
        onError: () =>
          Alert.alert("Drafting failed", "The AI could not draft an email. Please try again."),
      },
    );
  }

  if (appQuery.isLoading) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Candidate" }} />
        <LoadingState label="Loading" />
      </View>
    );
  }
  if (appQuery.isError || !app) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Candidate" }} />
        <ErrorState onRetry={appQuery.refetch} />
      </View>
    );
  }

  const c = app.candidate;
  const bottomPad = insets.bottom + 24;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: app.job?.title ?? "Candidate" }} />
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 22 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
      >
        {/* Candidate header */}
        <View style={styles.header}>
          <Avatar first={c?.firstName} last={c?.lastName} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.name, { color: colors.foreground }]}>
              {c ? `${c.firstName} ${c.lastName}` : "Candidate"}
            </Text>
            {c?.currentTitle ? (
              <Text style={[styles.sub, { color: colors.mutedForeground }]} numberOfLines={1}>
                {c.currentTitle}
                {c.currentCompany ? ` · ${c.currentCompany}` : ""}
              </Text>
            ) : null}
            <View style={styles.badgeRow}>
              <Badge label={titleCase(app.status)} tone={appStatusTone(app.status)} />
              <Badge label={titleCase(app.source)} tone="muted" />
            </View>
          </View>
        </View>

        {/* Stage mover */}
        <Section title="Pipeline stage" colors={colors}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageScroll}>
            {stages.map((stage) => {
              const active = stage.id === app.stageId;
              return (
                <Pressable
                  key={stage.id}
                  onPress={() => moveStage(stage.id)}
                  disabled={updateApp.isPending}
                  testID={`stage-${stage.id}`}
                  style={[
                    styles.stageChip,
                    {
                      backgroundColor: active ? colors.primary : colors.secondary,
                      borderRadius: 999,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.stageChipText,
                      { color: active ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {stage.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Section>

        {/* AI analysis */}
        <Section title="AI analysis" colors={colors}>
          <View style={[styles.aiCard, { backgroundColor: colors.accent, borderRadius: colors.radius + 2 }]}>
            {typeof app.aiScore === "number" ? (
              <View style={{ gap: 8 }}>
                <View style={styles.aiScoreRow}>
                  <Feather name="zap" size={16} color={colors.accentForeground} />
                  <Text style={[styles.aiScore, { color: colors.accentForeground }]}>
                    Match score: {app.aiScore}/100
                  </Text>
                </View>
                {app.aiSummary ? (
                  <Text style={[styles.aiSummary, { color: colors.accentForeground }]}>{app.aiSummary}</Text>
                ) : null}
              </View>
            ) : (
              <Text style={[styles.aiSummary, { color: colors.accentForeground }]}>
                Run an AI analysis to score this candidate against the job requirements.
              </Text>
            )}
            <View style={{ marginTop: 12, gap: 8 }}>
              <Button
                label={analyze.isPending ? "Analyzing" : typeof app.aiScore === "number" ? "Refresh analysis" : "Analyze with AI"}
                icon="zap"
                onPress={() => runAnalysis(false)}
                loading={analyze.isPending}
                testID="analyze-button"
              />
              {typeof app.aiScore === "number" ? (
                <>
                  <Button
                    label="Force new analysis"
                    icon="refresh-cw"
                    variant="secondary"
                    onPress={() => runAnalysis(true)}
                    disabled={analyze.isPending}
                    testID="force-analyze-button"
                  />
                  <Text style={[styles.aiSummary, { color: colors.mutedForeground }]}>
                    Refresh reuses the saved result when the candidate and job are unchanged. Force new analysis always recomputes.
                  </Text>
                </>
              ) : null}
            </View>
          </View>
        </Section>

        {/* Documents / Resume */}
        <Section title={`Documents (${resumes.length})`} colors={colors}>
          {candidateQuery.isLoading ? (
            <ActivityIndicator size="small" color={colors.mutedForeground} />
          ) : candidateQuery.isError ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              Could not load resumes.
            </Text>
          ) : resumes.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              No resume on file for this candidate.
            </Text>
          ) : (
            resumes.map((r) => (
              <Card key={r.id}>
                <Pressable
                  style={styles.resumeRow}
                  onPress={() => setViewerResume(r)}
                  testID={`resume-view-${r.id}`}
                >
                  <View style={[styles.fileIcon, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
                    <Feather name="file-text" size={18} color={colors.mutedForeground} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.resumeTitle, { color: colors.foreground }]} numberOfLines={1}>
                      {r.fileName}
                    </Text>
                    <Text style={[styles.resumeMeta, { color: colors.mutedForeground }]}>
                      Version {r.version} · {formatDate(r.createdAt)}
                    </Text>
                  </View>
                  <Feather name="eye" size={18} color={colors.mutedForeground} />
                  {r.fileUrl ? (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        openResumeExternally(r.fileUrl!);
                      }}
                      hitSlop={10}
                      testID={`resume-download-${r.id}`}
                    >
                      <Feather name="download" size={18} color={colors.mutedForeground} />
                    </Pressable>
                  ) : null}
                </Pressable>
              </Card>
            ))
          )}
        </Section>

        {/* Notes */}
        <Section title="Notes" colors={colors}>
          <View style={styles.inputRow}>
            <TextInput
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Add a note"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[
                styles.input,
                { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius },
              ]}
              testID="note-input"
            />
            <Pressable
              onPress={submitNote}
              disabled={!noteText.trim() || createNote.isPending}
              testID="note-submit"
              style={[
                styles.sendBtn,
                {
                  backgroundColor: noteText.trim() ? colors.primary : colors.muted,
                  borderRadius: colors.radius,
                },
              ]}
            >
              {createNote.isPending ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Feather name="send" size={18} color={colors.primaryForeground} />
              )}
            </Pressable>
          </View>
          {notes.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No notes yet.</Text>
          ) : (
            notes.map((n) => (
              <View key={n.id} style={[styles.itemCard, { borderColor: colors.border, borderRadius: colors.radius + 2 }]}>
                <View style={styles.itemHead}>
                  <Text style={[styles.author, { color: colors.foreground }]}>{n.authorName ?? "Team member"}</Text>
                  <Text style={[styles.time, { color: colors.mutedForeground }]}>{relativeTime(n.createdAt)}</Text>
                </View>
                <Text style={[styles.body, { color: colors.foreground }]}>{n.body}</Text>
              </View>
            ))
          )}
        </Section>

        {/* Feedback */}
        <Section title="Feedback" colors={colors}>
          {feedback.length > 0 || interviews.length > 0 ? (
            <View
              style={[
                styles.summaryCard,
                { borderColor: colors.primary + "33", backgroundColor: colors.primary + "0D", borderRadius: colors.radius + 2 },
              ]}
            >
              <View style={styles.summaryHead}>
                <Feather name="zap" size={15} color={colors.primary} />
                <Text style={[styles.summaryTitle, { color: colors.primary }]}>Feedback Summary</Text>
              </View>
              {feedbackSummary ? (
                <View style={{ gap: 10 }}>
                  <View style={styles.consensusRow}>
                    <Text style={[styles.consensusLabel, { color: colors.mutedForeground }]}>Consensus:</Text>
                    <Text style={[styles.consensusValue, { color: colors.foreground }]}>
                      {titleCase(feedbackSummary.consensus.replace(/_/g, " "))}
                    </Text>
                  </View>
                  <Text style={[styles.body, { color: colors.foreground }]}>{feedbackSummary.summary}</Text>
                  {feedbackSummary.themes.length > 0 ? (
                    <View style={{ gap: 4 }}>
                      <Text style={[styles.summarySub, { color: colors.foreground }]}>Common themes</Text>
                      {feedbackSummary.themes.map((t, i) => (
                        <View key={`th-${i}`} style={styles.bulletRow}>
                          <View style={[styles.smallBullet, { backgroundColor: colors.mutedForeground }]} />
                          <Text style={[styles.bulletText, { color: colors.foreground }]}>{t}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {feedbackSummary.disagreements.length > 0 ? (
                    <View style={{ gap: 4 }}>
                      <Text style={[styles.summarySub, { color: colors.warning }]}>Disagreements</Text>
                      {feedbackSummary.disagreements.map((d, i) => (
                        <View key={`dg-${i}`} style={styles.bulletRow}>
                          <View style={[styles.smallBullet, { backgroundColor: colors.warning }]} />
                          <Text style={[styles.bulletText, { color: colors.foreground }]}>{d}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : (
                <Text style={[styles.body, { color: colors.mutedForeground }]}>
                  Synthesize all feedback and interview notes into consensus, themes, and disagreements.
                </Text>
              )}
              <Button
                label={
                  summarizeFeedback.isPending
                    ? "Summarizing..."
                    : feedbackSummary
                      ? "Refresh summary"
                      : "Summarize with AI"
                }
                icon="zap"
                onPress={summarize}
                loading={summarizeFeedback.isPending}
                testID="feedback-summarize"
              />
            </View>
          ) : null}
          <View style={[styles.feedbackForm, { borderColor: colors.border, borderRadius: colors.radius + 2 }]}>
            <View style={styles.recRow}>
              {RECOMMENDATIONS.map((r) => {
                const active = recommendation === r;
                const tone = recommendationTone(r);
                return (
                  <Pressable
                    key={r}
                    onPress={() => setRecommendation(r)}
                    testID={`rec-${r}`}
                    style={[
                      styles.recChip,
                      {
                        backgroundColor: active ? colors.primary : colors.secondary,
                        borderRadius: 999,
                      },
                    ]}
                  >
                    <Text style={[styles.recText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                      {titleCase(r)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.ratingRow}>
              {RATINGS.map((n) => {
                const active = n <= rating;
                return (
                  <Pressable
                    key={n}
                    onPress={() => setRating(n)}
                    testID={`rating-${n}`}
                    hitSlop={6}
                  >
                    <Feather
                      name="star"
                      size={26}
                      color={active ? colors.warning : colors.muted}
                    />
                  </Pressable>
                );
              })}
              <Text style={[styles.ratingLabel, { color: colors.mutedForeground }]}>
                {rating}/5
              </Text>
            </View>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Add a comment (optional)"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[
                styles.commentInput,
                { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius },
              ]}
              testID="feedback-comment"
            />
            <Button
              label="Submit feedback"
              icon="check"
              onPress={submitFeedback}
              loading={createFeedback.isPending}
              testID="feedback-submit"
            />
          </View>
          {feedback.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No feedback yet.</Text>
          ) : (
            feedback.map((f) => (
              <View key={f.id} style={[styles.itemCard, { borderColor: colors.border, borderRadius: colors.radius + 2 }]}>
                <View style={styles.itemHead}>
                  <Text style={[styles.author, { color: colors.foreground }]}>{f.authorName ?? "Team member"}</Text>
                  <Badge label={titleCase(f.recommendation)} tone={recommendationTone(f.recommendation)} />
                </View>
                {typeof f.rating === "number" ? (
                  <View style={[styles.starsRow, { marginTop: 6 }]}>
                    {RATINGS.map((n) => (
                      <Feather
                        key={n}
                        name="star"
                        size={14}
                        color={n <= (f.rating ?? 0) ? colors.warning : colors.muted}
                      />
                    ))}
                  </View>
                ) : null}
                {f.comment ? <Text style={[styles.body, { color: colors.foreground, marginTop: 6 }]}>{f.comment}</Text> : null}
                <Text style={[styles.time, { color: colors.mutedForeground, marginTop: 6 }]}>
                  {relativeTime(f.createdAt)}
                </Text>
              </View>
            ))
          )}
        </Section>

        <Section title="Interviews" colors={colors}>
          <Button
            label="Schedule interview"
            icon="calendar"
            variant="secondary"
            onPress={() => setScheduleOpen(true)}
            testID="interview-schedule-open"
          />
          {interviews.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No interviews scheduled.</Text>
          ) : (
            interviews.map((iv) => (
              <View key={iv.id} style={[styles.itemCard, { borderColor: colors.border, borderRadius: colors.radius + 2 }]}>
                <View style={styles.itemHead}>
                  <Text style={[styles.author, { color: colors.foreground }]}>{titleCase(iv.type)}</Text>
                  <Badge label={titleCase(iv.status)} tone={interviewStatusTone(iv.status)} />
                </View>
                <Text style={[styles.body, { color: colors.foreground, marginTop: 4 }]}>
                  {formatDateTime(iv.scheduledAt)}
                </Text>
                {iv.interviewerName ? (
                  <Text style={[styles.metaLine, { color: colors.mutedForeground }]}>
                    With {iv.interviewerName}
                  </Text>
                ) : null}
                {iv.location ? (
                  <Text style={[styles.metaLine, { color: colors.mutedForeground }]}>{iv.location}</Text>
                ) : null}
                {iv.notes ? (
                  <Text style={[styles.body, { color: colors.foreground, marginTop: 6 }]}>{iv.notes}</Text>
                ) : null}
              </View>
            ))
          )}
        </Section>

        <Section title="Emails" colors={colors}>
          <Button
            label="Compose email"
            icon="mail"
            variant="secondary"
            onPress={() => {
              setEmailDraft(null);
              setEmailOpen(true);
            }}
            testID="email-compose-open"
          />
          <View style={styles.draftRow}>
            <Button
              label="AI Outreach"
              icon="zap"
              variant="ghost"
              onPress={() => handleDraftEmail("outreach")}
              disabled={draftEmail.isPending}
              loading={draftEmail.isPending && draftEmail.variables?.data?.kind === "outreach"}
              style={styles.draftBtn}
              testID="email-draft-outreach"
            />
            <Button
              label="AI Status Update"
              icon="zap"
              variant="ghost"
              onPress={() => handleDraftEmail("status_change")}
              disabled={draftEmail.isPending}
              loading={draftEmail.isPending && draftEmail.variables?.data?.kind === "status_change"}
              style={styles.draftBtn}
              testID="email-draft-status"
            />
          </View>
          {emails.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No emails sent yet.</Text>
          ) : (
            emails.map((em) => (
              <View key={em.id} style={[styles.itemCard, { borderColor: colors.border, borderRadius: colors.radius + 2 }]}>
                <View style={styles.itemHead}>
                  <Text style={[styles.author, { color: colors.foreground }]} numberOfLines={1}>
                    {em.subject}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Badge
                      label={
                        em.status === "failed"
                          ? "Failed"
                          : em.status === "queued"
                            ? "Queued"
                            : "Sent"
                      }
                      tone={
                        em.status === "failed"
                          ? "destructive"
                          : em.status === "queued"
                            ? "warning"
                            : "success"
                      }
                    />
                    <Badge
                      label={em.type === "status_change" ? "Auto" : "Manual"}
                      tone={em.type === "status_change" ? "info" : "muted"}
                    />
                  </View>
                </View>
                <Text style={[styles.body, { color: colors.foreground, marginTop: 4 }]}>{em.body}</Text>
                {em.status === "failed" && em.error ? (
                  <Text style={[styles.body, { color: colors.destructive, marginTop: 4 }]}>
                    Delivery failed: {em.error}
                  </Text>
                ) : null}
                <Text style={[styles.time, { color: colors.mutedForeground, marginTop: 6 }]}>
                  {[em.toEmail, relativeTime(em.createdAt)].filter(Boolean).join(" · ")}
                </Text>
              </View>
            ))
          )}
        </Section>

        <Section title="Status" colors={colors}>
          <View style={styles.statusRow}>
            {STATUS_ACTIONS.map((s) => {
              const active = app?.status === s.value;
              return (
                <Pressable
                  key={s.value}
                  onPress={() => changeStatus(s.value, s.confirm)}
                  disabled={active || updateApp.isPending}
                  testID={`status-${s.value}`}
                  style={[
                    styles.statusChip,
                    {
                      backgroundColor: active ? colors.primary : colors.secondary,
                      borderRadius: colors.radius,
                      opacity: active ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.statusText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
      </KeyboardAwareScrollViewCompat>

      <ResumeViewer
        resume={viewerResume}
        visible={viewerResume !== null}
        onClose={() => setViewerResume(null)}
      />
      <ScheduleInterviewModal
        visible={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onSubmit={scheduleInterview}
        pending={createInterview.isPending}
        error={createInterview.isError}
      />
      <ComposeEmailModal
        visible={emailOpen}
        onClose={() => {
          setEmailOpen(false);
          setEmailDraft(null);
        }}
        onSubmit={submitEmail}
        pending={sendEmail.isPending}
        error={sendEmail.isError}
        defaultTo={app?.candidate?.email ?? null}
        defaultSubject={emailDraft?.subject ?? ""}
        defaultBody={emailDraft?.body ?? ""}
      />
    </View>
  );
}

function ScheduleInterviewModal({
  visible,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
    scheduledAt: string;
    type: InterviewType;
    interviewerName?: string;
    location?: string;
    notes?: string;
  }) => void;
  pending: boolean;
  error: boolean;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<InterviewType>("video");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [interviewerName, setInterviewerName] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  React.useEffect(() => {
    if (visible) {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      setType("video");
      setDate(`${yyyy}-${mm}-${dd}`);
      setTime("10:00");
      setInterviewerName("");
      setLocation("");
      setNotes("");
    }
  }, [visible]);

  const parsed = parseDateTime(date, time);
  const valid = parsed !== null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={[modalStyles.modal, { backgroundColor: colors.background }]}>
        <View style={modalStyles.head}>
          <Text style={[modalStyles.title, { color: colors.foreground }]}>Schedule interview</Text>
          <Pressable onPress={onClose} testID="interview-close" hitSlop={10}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <KeyboardAwareScrollViewCompat
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 18 }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          <View style={{ gap: 8 }}>
            <Text style={[modalStyles.label, { color: colors.foreground }]}>Type</Text>
            <View style={modalStyles.chipWrap}>
              {INTERVIEW_TYPES.map((t) => {
                const active = type === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    style={[modalStyles.chip, { backgroundColor: active ? colors.primary : colors.secondary, borderRadius: 999 }]}
                  >
                    <Text style={[modalStyles.chipText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                      {titleCase(t)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={modalStyles.twoCol}>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={[modalStyles.label, { color: colors.foreground }]}>Date</Text>
              <TextInput
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                style={[modalStyles.input, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
                testID="interview-date"
              />
            </View>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={[modalStyles.label, { color: colors.foreground }]}>Time</Text>
              <TextInput
                value={time}
                onChangeText={setTime}
                placeholder="HH:MM"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                style={[modalStyles.input, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
                testID="interview-time"
              />
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[modalStyles.label, { color: colors.foreground }]}>Interviewer (optional)</Text>
            <TextInput
              value={interviewerName}
              onChangeText={setInterviewerName}
              placeholder="Name"
              placeholderTextColor={colors.mutedForeground}
              style={[modalStyles.input, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
              testID="interview-interviewer"
            />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[modalStyles.label, { color: colors.foreground }]}>Location / link (optional)</Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Zoom, office, etc."
              placeholderTextColor={colors.mutedForeground}
              style={[modalStyles.input, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
              testID="interview-location"
            />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[modalStyles.label, { color: colors.foreground }]}>Notes (optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Agenda, focus areas"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[modalStyles.textarea, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
              testID="interview-notes"
            />
          </View>
          {!valid && (date || time) ? (
            <Text style={[modalStyles.error, { color: colors.destructive }]}>
              Enter a valid date (YYYY-MM-DD) and time (HH:MM).
            </Text>
          ) : null}
          <Button
            label="Schedule"
            icon="calendar"
            onPress={() =>
              parsed &&
              onSubmit({
                scheduledAt: parsed,
                type,
                interviewerName: interviewerName.trim() || undefined,
                location: location.trim() || undefined,
                notes: notes.trim() || undefined,
              })
            }
            disabled={!valid}
            loading={pending}
            testID="interview-submit"
          />
          {error ? (
            <Text style={[modalStyles.error, { color: colors.destructive }]}>
              Could not schedule the interview. Please try again.
            </Text>
          ) : null}
        </KeyboardAwareScrollViewCompat>
      </View>
    </Modal>
  );
}

function ComposeEmailModal({
  visible,
  onClose,
  onSubmit,
  pending,
  error,
  defaultTo,
  defaultSubject,
  defaultBody,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (subject: string, body: string) => void;
  pending: boolean;
  error: boolean;
  defaultTo: string | null;
  defaultSubject?: string;
  defaultBody?: string;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  React.useEffect(() => {
    if (visible) {
      setSubject(defaultSubject ?? "");
      setBody(defaultBody ?? "");
    }
  }, [visible, defaultSubject, defaultBody]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={[modalStyles.modal, { backgroundColor: colors.background }]}>
        <View style={modalStyles.head}>
          <Text style={[modalStyles.title, { color: colors.foreground }]}>Compose email</Text>
          <Pressable onPress={onClose} testID="email-close" hitSlop={10}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <KeyboardAwareScrollViewCompat
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 18 }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          {defaultTo ? (
            <Text style={[modalStyles.toLine, { color: colors.mutedForeground }]}>To: {defaultTo}</Text>
          ) : null}
          <View style={{ gap: 8 }}>
            <Text style={[modalStyles.label, { color: colors.foreground }]}>Subject</Text>
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Subject"
              placeholderTextColor={colors.mutedForeground}
              style={[modalStyles.input, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
              testID="email-subject"
              autoFocus
            />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[modalStyles.label, { color: colors.foreground }]}>Message</Text>
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="Write your message"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[modalStyles.bodyArea, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
              testID="email-body"
            />
          </View>
          <Button
            label="Send email"
            icon="send"
            onPress={() => onSubmit(subject.trim(), body.trim())}
            disabled={!subject.trim() || !body.trim()}
            loading={pending}
            testID="email-submit"
          />
          {error ? (
            <Text style={[modalStyles.error, { color: colors.destructive }]}>
              Could not send the email. Please try again.
            </Text>
          ) : null}
        </KeyboardAwareScrollViewCompat>
      </View>
    </Modal>
  );
}

function parseDateTime(date: string, time: string): string | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  const tm = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!dm || !tm) return null;
  const [, y, mo, d] = dm;
  const [, h, mi] = tm;
  const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString();
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Section({
  title,
  colors,
  children,
}: {
  title: string;
  colors: ReturnType<typeof useColors>;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  name: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  sub: { fontSize: 14, fontFamily: "Inter_400Regular" },
  badgeRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  stageScroll: { gap: 8, paddingVertical: 2 },
  stageChip: { paddingHorizontal: 16, paddingVertical: 9 },
  stageChipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  aiCard: { padding: 16 },
  aiScoreRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  aiScore: { fontSize: 16, fontFamily: "Inter_700Bold" },
  aiSummary: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  resumeRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  fileIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  resumeTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  resumeMeta: { fontSize: 13, fontFamily: "Inter_400Regular" },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  sendBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  itemCard: { borderWidth: 1, padding: 14, gap: 6 },
  itemHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  author: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  time: { fontSize: 12, fontFamily: "Inter_400Regular" },
  body: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  feedbackForm: { borderWidth: 1, padding: 14, gap: 12 },
  summaryCard: { borderWidth: 1, padding: 14, gap: 12 },
  summaryHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  summarySub: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  consensusRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  consensusLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  consensusValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  smallBullet: { width: 5, height: 5, borderRadius: 2.5, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  draftRow: { flexDirection: "row", gap: 8 },
  draftBtn: { flex: 1 },
  recRow: { flexDirection: "row", gap: 8 },
  recChip: { flex: 1, paddingVertical: 10, alignItems: "center" },
  recText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  commentInput: { minHeight: 64, maxHeight: 140, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", textAlignVertical: "top" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  ratingLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginLeft: 6 },
  starsRow: { flexDirection: "row", gap: 3 },
  metaLine: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statusRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  statusChip: { flexGrow: 1, paddingVertical: 12, paddingHorizontal: 12, alignItems: "center" },
  statusText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});

const modalStyles = StyleSheet.create({
  modal: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: Platform.OS === "web" ? 24 : 16, paddingBottom: 12 },
  title: { fontSize: 20, fontFamily: "Inter_700Bold" },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  input: { height: 46, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular" },
  textarea: { minHeight: 80, maxHeight: 160, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", textAlignVertical: "top" },
  bodyArea: { minHeight: 160, maxHeight: 280, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", textAlignVertical: "top" },
  chipWrap: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  twoCol: { flexDirection: "row", gap: 12 },
  toLine: { fontSize: 14, fontFamily: "Inter_400Regular" },
  error: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
