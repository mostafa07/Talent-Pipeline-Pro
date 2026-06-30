import { Feather } from "@expo/vector-icons";
import { getListJobsQueryKey, useListJobs, type Job } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TabHeader } from "@/components/tab-header";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  jobStatusTone,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

const FILTERS = ["all", "open", "draft", "closed"] as const;
type Filter = (typeof FILTERS)[number];

export default function JobsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activeCompanyId, activeCompany } = useApp();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const { data, isLoading, isError, refetch, isRefetching } = useListJobs(
    { companyId: activeCompanyId ?? 0 },
    {
      query: {
        enabled: !!activeCompanyId,
        queryKey: getListJobsQueryKey({ companyId: activeCompanyId ?? 0 }),
      },
    },
  );

  const jobs: Job[] = data ?? [];
  const filtered = jobs.filter((j) => {
    const matchesFilter = filter === "all" || j.status === filter;
    const matchesSearch =
      !search.trim() ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      (j.department ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const bottomPad = (Platform.OS === "web" ? 84 : 64) + insets.bottom + 16;

  function renderBody() {
    if (!activeCompanyId) {
      return (
        <EmptyState
          icon="briefcase"
          title="No workspace selected"
          description="Choose a company in Settings to view its jobs."
        />
      );
    }
    if (isLoading) return <LoadingState label="Loading jobs" />;
    if (isError) return <ErrorState onRetry={refetch} />;

    return (
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        scrollEnabled={filtered.length > 0}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 12 }}
        onRefresh={refetch}
        refreshing={isRefetching}
        ListEmptyComponent={
          <EmptyState
            icon="briefcase"
            title="No jobs found"
            description={
              search || filter !== "all"
                ? "Try adjusting your search or filters."
                : "There are no job posts in this workspace yet."
            }
          />
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/job/${item.id}`)} testID={`job-${item.id}`}>
            <View style={styles.cardTop}>
              <Text style={[styles.jobTitle, { color: colors.foreground }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Badge label={titleCase(item.status)} tone={jobStatusTone(item.status)} />
            </View>
            <View style={styles.metaRow}>
              {item.department ? (
                <View style={styles.metaItem}>
                  <Feather name="grid" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                    {item.department}
                  </Text>
                </View>
              ) : null}
              {item.location ? (
                <View style={styles.metaItem}>
                  <Feather name="map-pin" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                    {item.location}
                  </Text>
                </View>
              ) : null}
            </View>
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <View style={styles.metaItem}>
                <Feather name="users" size={14} color={colors.primary} />
                <Text style={[styles.count, { color: colors.foreground }]}>
                  {item.candidateCount ?? 0} candidates
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </View>
          </Card>
        )}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <TabHeader title="Jobs" subtitle={activeCompany?.name ?? "TalentFlow"} />

      {activeCompanyId ? (
        <View style={styles.controls}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.secondary, borderRadius: colors.radius },
            ]}
          >
            <Feather name="search" size={16} color={colors.mutedForeground} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search jobs"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.searchInput, { color: colors.foreground }]}
              testID="job-search"
            />
          </View>
          <View style={styles.chips}>
            {FILTERS.map((f) => {
              const active = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.secondary,
                      borderRadius: 999,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? colors.primaryForeground : colors.mutedForeground },
                    ]}
                  >
                    {titleCase(f)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controls: { paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  chips: { flexDirection: "row", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  jobTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 10 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  meta: { fontSize: 13, fontFamily: "Inter_400Regular" },
  footer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  count: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
