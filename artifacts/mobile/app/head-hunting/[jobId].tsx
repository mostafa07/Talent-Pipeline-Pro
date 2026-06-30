import { Feather } from "@expo/vector-icons";
import {
  getGetJobQueryKey,
  useGetJob,
  useImportHeadHunting,
  useSearchHeadHunting,
  type SourcedCandidate,
} from "@workspace/api-client-react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

function getApiError(err: unknown): { status?: number; message?: string } {
  if (err && typeof err === "object") {
    const e = err as { status?: number; data?: { error?: string } };
    return { status: e.status, message: e.data?.error };
  }
  return {};
}

export default function HeadHuntingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { jobId: jobIdStr } = useLocalSearchParams<{ jobId: string }>();
  const jobId = Number(jobIdStr);

  const { activeCompany } = useApp();
  const isPro = activeCompany?.plan === "pro";

  const jobQuery = useGetJob(jobId, {
    query: { enabled: !!jobId && isPro, queryKey: getGetJobQueryKey(jobId) },
  });

  const [keywords, setKeywords] = useState("");
  const [location, setLocation] = useState("");
  const [results, setResults] = useState<SourcedCandidate[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);

  const search = useSearchHeadHunting();
  const importMutation = useImportHeadHunting();

  const bottomPad = insets.bottom + 32;

  function runSearch() {
    setNotice(null);
    search.mutate(
      {
        jobId,
        data: {
          keywords: keywords.trim() || undefined,
          location: location.trim() || undefined,
        },
      },
      {
        onSuccess: (res) => {
          setResults(res.results);
          setSelected(new Set(res.results.map((r) => r.externalId)));
          if (res.results.length === 0) {
            setNotice("No candidates found for this search.");
          }
        },
        onError: (err) => {
          const { status, message } = getApiError(err);
          if (status === 503) {
            setNotice(message ?? "Candidate sourcing is not configured.");
          } else {
            setNotice(message ?? "Sourcing failed. Please try again.");
          }
          setResults([]);
        },
      },
    );
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function runImport() {
    const chosen = results.filter((r) => selected.has(r.externalId));
    if (chosen.length === 0) return;
    importMutation.mutate(
      { jobId, data: { candidates: chosen } },
      {
        onSuccess: (res) => {
          setNotice(
            `${res.imported} candidate${res.imported === 1 ? "" : "s"} imported into the pipeline.`,
          );
          setResults([]);
          setSelected(new Set());
        },
        onError: () => setNotice("Import failed. Please try again."),
      },
    );
  }

  if (!isPro) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Head Hunting AI" }} />
        <View style={styles.upsell}>
          <View
            style={[
              styles.upsellIcon,
              { backgroundColor: colors.accent, borderRadius: 999 },
            ]}
          >
            <Feather name="zap" size={26} color={colors.accentForeground} />
          </View>
          <Text style={[styles.upsellTitle, { color: colors.foreground }]}>
            Head Hunting AI is a PRO feature
          </Text>
          <Text style={[styles.upsellText, { color: colors.mutedForeground }]}>
            Upgrade your workspace to PRO to source external candidates, rank
            them with AI, and import them into your pipeline. You can upgrade
            from the web app under Workspace Settings.
          </Text>
          <View style={{ marginTop: 20, alignSelf: "stretch" }}>
            <Button
              label="Go back"
              icon="arrow-left"
              variant="secondary"
              onPress={() => router.back()}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Head Hunting AI" }} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 18 }}
        keyboardShouldPersistTaps="handled"
      >
        {jobQuery.data ? (
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Sourcing for {jobQuery.data.title}
          </Text>
        ) : null}

        <View style={{ gap: 12 }}>
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Keywords
            </Text>
            <TextInput
              value={keywords}
              onChangeText={setKeywords}
              placeholder="Defaults to job title"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                  borderRadius: colors.radius,
                },
              ]}
            />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Location
            </Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Defaults to job location"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  borderColor: colors.border,
                  backgroundColor: colors.card,
                  borderRadius: colors.radius,
                },
              ]}
            />
          </View>
          <Button
            label={search.isPending ? "Sourcing..." : "Source candidates"}
            icon="search"
            onPress={runSearch}
            loading={search.isPending}
          />
        </View>

        {notice ? (
          <Text style={[styles.notice, { color: colors.mutedForeground }]}>
            {notice}
          </Text>
        ) : null}

        {results.length === 0 && !search.isPending && !notice ? (
          <EmptyState
            icon="users"
            title="No results yet"
            description="Run a search to source external candidates for this role."
          />
        ) : null}

        {results.map((r) => {
          const isSelected = selected.has(r.externalId);
          return (
            <Card key={r.externalId} onPress={() => toggle(r.externalId)}>
              <View style={styles.resultRow}>
                <Feather
                  name={isSelected ? "check-square" : "square"}
                  size={20}
                  color={isSelected ? colors.primary : colors.mutedForeground}
                  style={{ marginTop: 2 }}
                />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.resultHead}>
                    <Text
                      style={[styles.resultName, { color: colors.foreground }]}
                      numberOfLines={1}
                    >
                      {r.firstName} {r.lastName}
                    </Text>
                    <Badge label={`${r.matchScore}% match`} tone="primary" />
                  </View>
                  {r.title ? (
                    <Text
                      style={[styles.resultSub, { color: colors.mutedForeground }]}
                      numberOfLines={1}
                    >
                      {r.title}
                      {r.company ? ` · ${r.company}` : ""}
                    </Text>
                  ) : null}
                  {r.location ? (
                    <Text
                      style={[styles.resultSub, { color: colors.mutedForeground }]}
                      numberOfLines={1}
                    >
                      {r.location}
                    </Text>
                  ) : null}
                  {r.matchSummary ? (
                    <Text
                      style={[styles.resultSummary, { color: colors.mutedForeground }]}
                    >
                      {r.matchSummary}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Card>
          );
        })}

        {results.length > 0 ? (
          <Button
            label={
              importMutation.isPending
                ? "Importing..."
                : `Import ${selected.size} to pipeline`
            }
            icon="user-plus"
            onPress={runImport}
            loading={importMutation.isPending}
            disabled={selected.size === 0}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  subtitle: { fontSize: 14, fontFamily: "Inter_500Medium" },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  notice: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  resultRow: { flexDirection: "row", gap: 12 },
  resultHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  resultName: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  resultSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  resultSummary: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
    marginTop: 2,
  },
  upsell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  upsellIcon: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  upsellTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 8,
  },
  upsellText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
});
