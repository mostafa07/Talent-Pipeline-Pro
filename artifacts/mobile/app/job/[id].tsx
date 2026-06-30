import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetJobQueryKey,
  getListJobApplicationsQueryKey,
  getListJobsQueryKey,
  useCreateApplication,
  useGetJob,
  useJobLeaderboard,
  useListJobApplications,
  useListStages,
  useRecommendCandidates,
  useUpdateJob,
  type Application,
  type LeaderboardEntry,
  type RecommendedCandidate,
  type Stage,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  appStatusTone,
  jobStatusTone,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

const JOB_STATUSES = ["open", "draft", "closed"] as const;

export default function JobPipelineScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const { activeCompany } = useApp();
  const isPro = activeCompany?.plan === "pro";

  const qc = useQueryClient();
  const jobQuery = useGetJob(jobId);
  const stagesQuery = useListStages(jobId);
  const appsQuery = useListJobApplications(jobId);
  const updateJob = useUpdateJob();

  const [recOpen, setRecOpen] = useState(false);
  const [leaderOpen, setLeaderOpen] = useState(false);
  const recommend = useRecommendCandidates();
  const leaderboard = useJobLeaderboard();
  const createApplication = useCreateApplication();
  const [addedIds, setAddedIds] = useState<number[]>([]);

  const job = jobQuery.data;
  const stages: Stage[] = [...(stagesQuery.data ?? [])].sort((a, b) => a.position - b.position);
  const apps: Application[] = appsQuery.data ?? [];

  const isLoading = jobQuery.isLoading || stagesQuery.isLoading || appsQuery.isLoading;
  const isError = jobQuery.isError || stagesQuery.isError || appsQuery.isError;
  const bottomPad = insets.bottom + 32;

  function refetchAll() {
    jobQuery.refetch();
    stagesQuery.refetch();
    appsQuery.refetch();
  }

  function openRecommendations() {
    setAddedIds([]);
    setRecOpen(true);
    recommend.mutate({ jobId });
  }

  function openLeaderboard() {
    setLeaderOpen(true);
    leaderboard.mutate({ jobId });
  }

  function addRecommended(candidateId: number) {
    if (createApplication.isPending) return;
    createApplication.mutate(
      { data: { jobId, candidateId, source: "other" } },
      {
        onSuccess: () => {
          if (Platform.OS !== "web")
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setAddedIds((prev) => [...prev, candidateId]);
          qc.invalidateQueries({ queryKey: getListJobApplicationsQueryKey(jobId) });
        },
      },
    );
  }

  function changeStatus(status: string) {
    if (!job || job.status === status || updateJob.isPending) return;
    if (Platform.OS !== "web") Haptics.selectionAsync();
    updateJob.mutate(
      { jobId, data: { status } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetJobQueryKey(jobId) });
          qc.invalidateQueries({ queryKey: getListJobsQueryKey() });
        },
      },
    );
  }

  function renderBody() {
    if (isLoading) return <LoadingState label="Loading pipeline" />;
    if (isError) return <ErrorState onRetry={refetchAll} />;
    if (stages.length === 0) {
      return <EmptyState icon="layers" title="No pipeline stages" description="This job has no stages configured." />;
    }

    return (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 22 }}>
        {job ? (
          <View style={styles.jobHead}>
            <Text style={[styles.jobTitle, { color: colors.foreground }]}>{job.title}</Text>
            <View style={styles.headMeta}>
              <Badge label={titleCase(job.status)} tone={jobStatusTone(job.status)} />
              {job.department ? (
                <Text style={[styles.headMetaText, { color: colors.mutedForeground }]}>{job.department}</Text>
              ) : null}
              {job.location ? (
                <Text style={[styles.headMetaText, { color: colors.mutedForeground }]}>· {job.location}</Text>
              ) : null}
            </View>
            <View style={styles.statusRow}>
              {JOB_STATUSES.map((s) => {
                const active = job.status === s;
                return (
                  <Pressable
                    key={s}
                    onPress={() => changeStatus(s)}
                    disabled={active || updateJob.isPending}
                    testID={`job-status-${s}`}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: active ? colors.primary : colors.secondary,
                        borderRadius: 999,
                      },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                      {titleCase(s)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.aiActions}>
              <Button
                label="Leaderboard"
                icon="bar-chart-2"
                variant="secondary"
                onPress={openLeaderboard}
                testID="leaderboard-button"
                style={styles.aiAction}
              />
              <Button
                label="Recommended"
                icon="star"
                variant="secondary"
                onPress={openRecommendations}
                testID="recommended-button"
                style={styles.aiAction}
              />
            </View>
            <Button
              label={isPro ? "Head Hunting AI" : "Head Hunting AI (PRO)"}
              icon="zap"
              variant="secondary"
              onPress={() => router.push(`/head-hunting/${jobId}`)}
              testID="head-hunting-button"
              style={{ marginTop: 4 }}
            />
          </View>
        ) : null}

        {stages.map((stage) => {
          const stageApps = apps.filter((a) => a.stageId === stage.id);
          return (
            <View key={stage.id} style={{ gap: 10 }}>
              <View style={styles.stageHead}>
                <View style={styles.stageHeadLeft}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: stage.color || colors.primary },
                    ]}
                  />
                  <Text style={[styles.stageName, { color: colors.foreground }]}>{stage.name}</Text>
                </View>
                <View style={[styles.countPill, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.countText, { color: colors.mutedForeground }]}>
                    {stageApps.length}
                  </Text>
                </View>
              </View>

              {stageApps.length === 0 ? (
                <Text style={[styles.stageEmpty, { color: colors.mutedForeground }]}>No candidates</Text>
              ) : (
                stageApps.map((app) => {
                  const c = app.candidate;
                  return (
                    <Card key={app.id} onPress={() => router.push(`/application/${app.id}`)} testID={`app-${app.id}`}>
                      <View style={styles.appRow}>
                        <Avatar first={c?.firstName} last={c?.lastName} size={40} />
                        <View style={{ flex: 1, gap: 3 }}>
                          <Text style={[styles.appName, { color: colors.foreground }]} numberOfLines={1}>
                            {c ? `${c.firstName} ${c.lastName}` : "Candidate"}
                          </Text>
                          {c?.currentTitle ? (
                            <Text style={[styles.appSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                              {c.currentTitle}
                            </Text>
                          ) : null}
                        </View>
                        <View style={{ alignItems: "flex-end", gap: 6 }}>
                          <Badge label={titleCase(app.status)} tone={appStatusTone(app.status)} />
                          {typeof app.aiScore === "number" ? (
                            <View style={styles.scoreRow}>
                              <Feather name="zap" size={12} color={colors.primary} />
                              <Text style={[styles.score, { color: colors.primary }]}>{app.aiScore}</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: job?.title ?? "Pipeline" }} />
      {renderBody()}

      <LeaderboardModal
        visible={leaderOpen}
        onClose={() => setLeaderOpen(false)}
        pending={leaderboard.isPending}
        error={leaderboard.isError}
        entries={leaderboard.data ?? []}
        onRetry={() => leaderboard.mutate({ jobId })}
        onSelect={(applicationId) => {
          setLeaderOpen(false);
          router.push(`/application/${applicationId}`);
        }}
      />

      <RecommendedModal
        visible={recOpen}
        onClose={() => setRecOpen(false)}
        pending={recommend.isPending}
        error={recommend.isError}
        items={recommend.data ?? []}
        addedIds={addedIds}
        adding={createApplication.isPending}
        onAdd={addRecommended}
        onRetry={() => recommend.mutate({ jobId })}
      />
    </View>
  );
}

function ModalShell({
  title,
  onClose,
  closeTestID,
  children,
}: {
  title: string;
  onClose: () => void;
  closeTestID: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.modal, { backgroundColor: colors.background }]}>
      <View style={styles.modalHead}>
        <Text style={[styles.modalTitle, { color: colors.foreground }]}>{title}</Text>
        <Pressable onPress={onClose} testID={closeTestID} hitSlop={10}>
          <Feather name="x" size={22} color={colors.mutedForeground} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 12 }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </View>
  );
}

function leaderboardTone(flag?: string | null) {
  if (flag === "recommended") return "success" as const;
  if (flag === "unlikely") return "destructive" as const;
  if (flag === "review") return "warning" as const;
  return "muted" as const;
}

function LeaderboardModal({
  visible,
  onClose,
  pending,
  error,
  entries,
  onRetry,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  pending: boolean;
  error: boolean;
  entries: LeaderboardEntry[];
  onRetry: () => void;
  onSelect: (applicationId: number) => void;
}) {
  const colors = useColors();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ModalShell title="Leaderboard" onClose={onClose} closeTestID="leaderboard-close">
        <Text style={[styles.modalIntro, { color: colors.mutedForeground }]}>
          AI ranking of applicants against this role.
        </Text>
        {pending ? (
          <LoadingState label="Ranking applicants" />
        ) : error ? (
          <ErrorState message="Could not rank applicants." onRetry={onRetry} />
        ) : entries.length === 0 ? (
          <EmptyState icon="bar-chart-2" title="No applicants to rank yet" />
        ) : (
          entries.map((entry, index) => (
            <Card
              key={entry.applicationId}
              onPress={() => onSelect(entry.applicationId)}
              testID={`leaderboard-${entry.applicationId}`}
            >
              <View style={styles.rankRow}>
                <View style={[styles.rankNum, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.rankNumText, { color: colors.foreground }]}>{index + 1}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.rankHead}>
                    <Text style={[styles.rankName, { color: colors.foreground }]} numberOfLines={1}>
                      {entry.candidateName}
                    </Text>
                    <View style={styles.scoreRow}>
                      <Feather name="zap" size={12} color={colors.primary} />
                      <Text style={[styles.score, { color: colors.primary }]}>{entry.score}</Text>
                    </View>
                  </View>
                  {entry.screeningFlag ? (
                    <Badge label={titleCase(entry.screeningFlag)} tone={leaderboardTone(entry.screeningFlag)} />
                  ) : null}
                  <Text style={[styles.rationale, { color: colors.mutedForeground }]}>{entry.rationale}</Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </ModalShell>
    </Modal>
  );
}

function RecommendedModal({
  visible,
  onClose,
  pending,
  error,
  items,
  addedIds,
  adding,
  onAdd,
  onRetry,
}: {
  visible: boolean;
  onClose: () => void;
  pending: boolean;
  error: boolean;
  items: RecommendedCandidate[];
  addedIds: number[];
  adding: boolean;
  onAdd: (candidateId: number) => void;
  onRetry: () => void;
}) {
  const colors = useColors();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ModalShell title="Recommended" onClose={onClose} closeTestID="recommended-close">
        <Text style={[styles.modalIntro, { color: colors.mutedForeground }]}>
          Past applicants who may be a strong fit for this role.
        </Text>
        {pending ? (
          <LoadingState label="Finding strong matches" />
        ) : error ? (
          <ErrorState message="Could not find recommendations." onRetry={onRetry} />
        ) : items.length === 0 ? (
          <EmptyState icon="star" title="No past applicants to recommend" />
        ) : (
          items.map((item) => {
            const c = item.candidate;
            const added = addedIds.includes(c.id);
            return (
              <Card key={c.id} testID={`recommended-${c.id}`}>
                <View style={styles.recRow}>
                  <Avatar first={c.firstName} last={c.lastName} size={40} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.rankHead}>
                      <Text style={[styles.rankName, { color: colors.foreground }]} numberOfLines={1}>
                        {c.firstName} {c.lastName}
                      </Text>
                      <View style={styles.scoreRow}>
                        <Feather name="zap" size={12} color={colors.primary} />
                        <Text style={[styles.score, { color: colors.primary }]}>{item.score}</Text>
                      </View>
                    </View>
                    {c.currentTitle ? (
                      <Text style={[styles.appSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {c.currentTitle}
                      </Text>
                    ) : null}
                    <Text style={[styles.rationale, { color: colors.mutedForeground }]}>{item.reason}</Text>
                  </View>
                </View>
                <View style={{ marginTop: 12 }}>
                  <Button
                    label={added ? "Added" : "Add to pipeline"}
                    icon={added ? "check" : "plus"}
                    variant={added ? "ghost" : "primary"}
                    onPress={() => onAdd(c.id)}
                    disabled={added || adding}
                    testID={`recommended-add-${c.id}`}
                  />
                </View>
              </Card>
            );
          })
        )}
      </ModalShell>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  jobHead: { gap: 8 },
  jobTitle: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.4 },
  headMeta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  headMetaText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statusRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  statusChip: { paddingHorizontal: 16, paddingVertical: 8 },
  statusText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  stageHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stageHeadLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  stageName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  countPill: { minWidth: 26, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, alignItems: "center" },
  countText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  stageEmpty: { fontSize: 13, fontFamily: "Inter_400Regular", paddingVertical: 4, paddingLeft: 18 },
  appRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  appName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  appSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  score: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  aiActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  aiAction: { flex: 1 },
  modal: { flex: 1 },
  modalHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "web" ? 24 : 16,
    paddingBottom: 12,
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalIntro: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  rankRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  rankNum: { width: 28, height: 28, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  rankNumText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  rankHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  rankName: { flex: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  rationale: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  recRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
});
