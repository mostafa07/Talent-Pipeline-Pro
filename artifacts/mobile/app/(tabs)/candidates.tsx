import { Feather } from "@expo/vector-icons";
import { getListCandidatesQueryKey, useListCandidates, type Candidate } from "@workspace/api-client-react";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TabHeader } from "@/components/tab-header";
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

export default function CandidatesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activeCompanyId, activeCompany } = useApp();
  const [search, setSearch] = useState("");

  const params = { companyId: activeCompanyId ?? 0, search: search.trim() || undefined };
  const { data, isLoading, isError, refetch, isRefetching } = useListCandidates(params, {
    query: { enabled: !!activeCompanyId, queryKey: getListCandidatesQueryKey(params) },
  });

  const candidates: Candidate[] = data ?? [];
  const bottomPad = (Platform.OS === "web" ? 84 : 64) + insets.bottom + 16;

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
          <EmptyState
            icon="users"
            title="No candidates found"
            description={
              search
                ? "Try a different search term."
                : "There are no candidates in this workspace yet."
            }
          />
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/candidate/${item.id}`)} testID={`candidate-${item.id}`}>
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
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </View>
          </Card>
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
        </View>
      ) : null}

      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controls: { paddingHorizontal: 16, paddingTop: 14 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  info: { flex: 1, gap: 3 },
  name: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
