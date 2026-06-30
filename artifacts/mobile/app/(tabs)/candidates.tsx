import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListCandidatesQueryKey,
  useListCandidates,
  useRestoreCandidate,
  type Candidate,
  type ListCandidatesParams,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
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
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

type CandidateView = "active" | "hired" | "archived";

const VIEWS: { value: CandidateView; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "hired", label: "Hired" },
  { value: "archived", label: "Archived" },
];

export default function CandidatesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const { activeCompanyId, activeCompany } = useApp();
  const [search, setSearch] = useState("");
  const [view, setView] = useState<CandidateView>("active");

  const params: ListCandidatesParams = {
    companyId: activeCompanyId ?? 0,
    search: search.trim() || undefined,
    ...(view === "archived" ? { archived: true } : {}),
    ...(view === "hired" ? { status: "hired" as const } : {}),
  };
  const { data, isLoading, isError, refetch, isRefetching } = useListCandidates(params, {
    query: { enabled: !!activeCompanyId, queryKey: getListCandidatesQueryKey(params) },
  });

  const restoreCandidate = useRestoreCandidate();

  function handleRestore(candidateId: number) {
    if (!activeCompanyId || restoreCandidate.isPending) return;
    restoreCandidate.mutate(
      { candidateId },
      {
        onSuccess: () => {
          if (Platform.OS !== "web")
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          qc.invalidateQueries({
            queryKey: getListCandidatesQueryKey({ companyId: activeCompanyId, archived: true }),
          });
          qc.invalidateQueries({
            queryKey: getListCandidatesQueryKey({ companyId: activeCompanyId }),
          });
        },
      },
    );
  }

  const candidates: Candidate[] = data ?? [];
  const bottomPad = (Platform.OS === "web" ? 84 : 64) + insets.bottom + 16;

  function emptyDescription() {
    if (search) return "Try a different search term.";
    if (view === "archived") return "No archived candidates.";
    if (view === "hired") return "No hired candidates yet.";
    return "There are no candidates in this workspace yet.";
  }

  function renderBody() {
    if (!activeCompanyId) {
      return (
        <EmptyState
          icon="users"
          title="No workspace selected"
          description="Choose a company in Settings to view its candidates."
        />
      );
    }
    if (isLoading) return <LoadingState label="Loading candidates" />;
    if (isError) return <ErrorState onRetry={refetch} />;

    return (
      <FlatList
        data={candidates}
        keyExtractor={(item) => String(item.id)}
        scrollEnabled={candidates.length > 0}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 12 }}
        onRefresh={refetch}
        refreshing={isRefetching}
        ListEmptyComponent={
          <EmptyState icon="users" title="No candidates found" description={emptyDescription()} />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/candidate/${item.id}`)}
            testID={`candidate-${item.id}`}
            style={({ pressed }) => [
              styles.cardOuter,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius + 4,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <View style={styles.row}>
              <Avatar first={item.firstName} last={item.lastName} />
              <View style={styles.info}>
                <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
                  {item.firstName} {item.lastName}
                </Text>
                {item.currentTitle ? (
                  <Text style={[styles.sub, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {item.currentTitle}
                    {item.currentCompany ? ` · ${item.currentCompany}` : ""}
                  </Text>
                ) : null}
                {item.location ? (
                  <View style={styles.metaItem}>
                    <Feather name="map-pin" size={12} color={colors.mutedForeground} />
                    <Text style={[styles.meta, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {item.location}
                    </Text>
                  </View>
                ) : null}
              </View>
              {view === "archived" ? (
                <Badge label="Archived" tone="muted" />
              ) : (
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              )}
            </View>
            {view === "archived" ? (
              <View style={{ marginTop: 12 }}>
                <Button
                  label="Restore"
                  icon="rotate-ccw"
                  variant="secondary"
                  onPress={() => handleRestore(item.id)}
                  loading={restoreCandidate.isPending && restoreCandidate.variables?.candidateId === item.id}
                  testID={`candidate-restore-${item.id}`}
                />
              </View>
            ) : null}
          </Pressable>
        )}
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <TabHeader title="Candidates" subtitle={activeCompany?.name ?? "TalentFlow"} />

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
              placeholder="Search by name, title, email"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.searchInput, { color: colors.foreground }]}
              testID="candidate-search"
            />
          </View>
          <View style={[styles.segment, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
            {VIEWS.map((v) => {
              const active = view === v.value;
              return (
                <Pressable
                  key={v.value}
                  onPress={() => setView(v.value)}
                  testID={`candidate-view-${v.value}`}
                  style={[
                    styles.segmentItem,
                    {
                      backgroundColor: active ? colors.card : "transparent",
                      borderRadius: colors.radius - 2,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? colors.foreground : colors.mutedForeground },
                    ]}
                  >
                    {v.label}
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
  segment: { flexDirection: "row", padding: 4, gap: 4 },
  segmentItem: { flex: 1, alignItems: "center", paddingVertical: 8 },
  segmentText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  cardOuter: { borderWidth: 1, padding: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  info: { flex: 1, gap: 3 },
  name: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
