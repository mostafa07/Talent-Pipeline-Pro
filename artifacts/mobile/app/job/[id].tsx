import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetJobQueryKey,
  getListJobsQueryKey,
  useGetJob,
  useListJobApplications,
  useListStages,
  useUpdateJob,
  type Application,
  type Stage,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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
    </View>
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
});
