import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetApplicationQueryKey,
  getListFeedbackQueryKey,
  getListJobApplicationsQueryKey,
  getListNotesQueryKey,
  getListStagesQueryKey,
  useAnalyzeApplication,
  useCreateFeedback,
  useCreateNote,
  useGetApplication,
  useListFeedback,
  useListNotes,
  useListStages,
  useUpdateApplication,
  type Feedback,
  type Note,
  type Stage,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import {
  Avatar,
  Badge,
  Button,
  ErrorState,
  LoadingState,
  appStatusTone,
  recommendationTone,
  relativeTime,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";

const RECOMMENDATIONS = ["hire", "maybe", "no_hire"] as const;
type Recommendation = (typeof RECOMMENDATIONS)[number];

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

  const stages: Stage[] = [...(stagesQuery.data ?? [])].sort((a, b) => a.position - b.position);
  const notes: Note[] = notesQuery.data ?? [];
  const feedback: Feedback[] = feedbackQuery.data ?? [];

  const [noteText, setNoteText] = useState("");
  const [recommendation, setRecommendation] = useState<Recommendation>("hire");
  const [comment, setComment] = useState("");

  const updateApp = useUpdateApplication();
  const createNote = useCreateNote();
  const createFeedback = useCreateFeedback();
  const analyze = useAnalyzeApplication();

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
        data: { recommendation, comment: comment.trim() || undefined },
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

  function runAnalysis() {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    analyze.mutate(
      { applicationId },
      { onSuccess: () => invalidate([getGetApplicationQueryKey(applicationId)]) },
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
            <View style={{ marginTop: 12 }}>
              <Button
                label={analyze.isPending ? "Analyzing" : typeof app.aiScore === "number" ? "Re-run analysis" : "Analyze with AI"}
                icon="zap"
                onPress={runAnalysis}
                loading={analyze.isPending}
                testID="analyze-button"
              />
            </View>
          </View>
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
                {f.comment ? <Text style={[styles.body, { color: colors.foreground }]}>{f.comment}</Text> : null}
                <Text style={[styles.time, { color: colors.mutedForeground, marginTop: 6 }]}>
                  {relativeTime(f.createdAt)}
                </Text>
              </View>
            ))
          )}
        </Section>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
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
  recRow: { flexDirection: "row", gap: 8 },
  recChip: { flex: 1, paddingVertical: 10, alignItems: "center" },
  recText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  commentInput: { minHeight: 64, maxHeight: 140, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", textAlignVertical: "top" },
});
