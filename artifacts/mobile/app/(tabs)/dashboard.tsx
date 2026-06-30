import { Feather } from "@expo/vector-icons";
import {
  getGetActivityQueryKey,
  getGetDashboardQueryKey,
  useGetActivity,
  useGetDashboard,
  type ActivityItem,
} from "@workspace/api-client-react";
import React from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TabHeader } from "@/components/tab-header";
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  StatPill,
  relativeTime,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeCompanyId, activeCompany } = useApp();
  const companyId = activeCompanyId ?? 0;

  const dashQuery = useGetDashboard(companyId, {
    query: { enabled: !!activeCompanyId, queryKey: getGetDashboardQueryKey(companyId) },
  });
  const activityQuery = useGetActivity(companyId, {
    query: { enabled: !!activeCompanyId, queryKey: getGetActivityQueryKey(companyId) },
  });

  const dashboard = dashQuery.data;
  const activity: ActivityItem[] = activityQuery.data ?? [];
  const bottomPad = (Platform.OS === "web" ? 84 : 64) + insets.bottom + 16;
  const isRefetching = dashQuery.isRefetching || activityQuery.isRefetching;

  function refetchAll() {
    dashQuery.refetch();
    activityQuery.refetch();
  }

  function renderBody() {
    if (!activeCompanyId) {
      return (
        <EmptyState
          icon="grid"
          title="No workspace selected"
          description="Choose or create a company in Settings to see your hiring overview."
        />
      );
    }
    if (dashQuery.isLoading) return <LoadingState label="Loading overview" />;
    if (dashQuery.isError) return <ErrorState onRetry={refetchAll} />;

    const stageBreakdown = dashboard?.stageBreakdown ?? [];
    const sourceBreakdown = dashboard?.sourceBreakdown ?? [];
    const maxStage = Math.max(1, ...stageBreakdown.map((s) => s.count));

    return (
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 24 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetchAll} />}
      >
        <View style={styles.statRow}>
          <StatPill value={dashboard?.openJobs ?? 0} label="Open jobs" />
          <StatPill value={dashboard?.activeApplications ?? 0} label="In pipeline" />
        </View>
        <View style={styles.statRow}>
          <StatPill value={dashboard?.totalCandidates ?? 0} label="Candidates" />
          <StatPill value={dashboard?.interviewsThisWeek ?? 0} label="Interviews / wk" />
          <StatPill value={dashboard?.hires ?? 0} label="Hires" />
        </View>

        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            CANDIDATES BY STAGE
          </Text>
          {stageBreakdown.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              No candidates in the pipeline yet.
            </Text>
          ) : (
            <Card>
              <View style={{ gap: 14 }}>
                {stageBreakdown.map((s) => (
                  <View key={s.name} style={{ gap: 6 }}>
                    <View style={styles.barLabelRow}>
                      <Text style={[styles.barLabel, { color: colors.foreground }]} numberOfLines={1}>
                        {s.name}
                      </Text>
                      <Text style={[styles.barCount, { color: colors.mutedForeground }]}>
                        {s.count}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.secondary }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            backgroundColor: colors.primary,
                            width: `${(s.count / maxStage) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </Card>
          )}
        </View>

        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            APPLICATIONS BY SOURCE
          </Text>
          {sourceBreakdown.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              No application sources yet.
            </Text>
          ) : (
            <Card>
              <View style={{ gap: 12 }}>
                {sourceBreakdown.map((s, i) => (
                  <View
                    key={s.source}
                    style={[
                      styles.sourceRow,
                      i > 0
                        ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 12 }
                        : null,
                    ]}
                  >
                    <Text style={[styles.sourceLabel, { color: colors.foreground }]}>
                      {titleCase(s.source)}
                    </Text>
                    <Text style={[styles.sourceCount, { color: colors.mutedForeground }]}>
                      {s.count}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          )}
        </View>

        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            RECENT ACTIVITY
          </Text>
          {activityQuery.isLoading ? (
            <LoadingState />
          ) : activity.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              No recent activity.
            </Text>
          ) : (
            <View style={{ gap: 10 }}>
              {activity.map((item) => (
                <Card key={item.id}>
                  <View style={styles.activityRow}>
                    <View style={[styles.activityIcon, { backgroundColor: colors.accent }]}>
                      <Feather name={activityIcon(item.type)} size={15} color={colors.accentForeground} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.activityText, { color: colors.foreground }]}>
                        {item.message}
                      </Text>
                      <Text style={[styles.activityMeta, { color: colors.mutedForeground }]}>
                        {[item.actorName, relativeTime(item.createdAt)].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <TabHeader title="Overview" subtitle={activeCompany?.name ?? "TalentFlow"} />
      {renderBody()}
    </View>
  );
}

function activityIcon(type: string): keyof typeof Feather.glyphMap {
  if (type.includes("note")) return "message-square";
  if (type.includes("interview")) return "calendar";
  if (type.includes("email")) return "mail";
  if (type.includes("feedback")) return "thumbs-up";
  if (type.includes("stage") || type.includes("application")) return "git-branch";
  if (type.includes("candidate")) return "user";
  if (type.includes("job")) return "briefcase";
  return "activity";
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  statRow: { flexDirection: "row", gap: 10 },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular" },
  barLabelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  barLabel: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 1 },
  barCount: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginLeft: 8 },
  barTrack: { height: 8, borderRadius: 999, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 999 },
  sourceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sourceLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  sourceCount: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  activityRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  activityIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  activityText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  activityMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
