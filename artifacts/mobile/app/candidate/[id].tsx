import { Feather } from "@expo/vector-icons";
import {
  useGetCandidate,
  type Application,
  type Resume,
} from "@workspace/api-client-react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Avatar,
  Badge,
  Card,
  ErrorState,
  LoadingState,
  appStatusTone,
  formatDate,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";

export default function CandidateDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const candidateId = Number(id);

  const { data: candidate, isLoading, isError, refetch } = useGetCandidate(candidateId);

  if (isLoading) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Profile" }} />
        <LoadingState label="Loading" />
      </View>
    );
  }
  if (isError || !candidate) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Profile" }} />
        <ErrorState onRetry={refetch} />
      </View>
    );
  }

  const resumes: Resume[] = candidate.resumes ?? [];
  const applications: Application[] = candidate.applications ?? [];
  const bottomPad = insets.bottom + 32;

  const contacts: { icon: keyof typeof Feather.glyphMap; value: string; href?: string }[] = [];
  if (candidate.email) contacts.push({ icon: "mail", value: candidate.email, href: `mailto:${candidate.email}` });
  if (candidate.phone) contacts.push({ icon: "phone", value: candidate.phone, href: `tel:${candidate.phone}` });
  if (candidate.location) contacts.push({ icon: "map-pin", value: candidate.location });
  if (candidate.linkedinUrl) contacts.push({ icon: "linkedin", value: "LinkedIn profile", href: candidate.linkedinUrl });

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: `${candidate.firstName} ${candidate.lastName}` }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 24 }}>
        <View style={styles.header}>
          <Avatar first={candidate.firstName} last={candidate.lastName} size={64} />
          <Text style={[styles.name, { color: colors.foreground }]}>
            {candidate.firstName} {candidate.lastName}
          </Text>
          {candidate.currentTitle ? (
            <Text style={[styles.sub, { color: colors.mutedForeground }]}>
              {candidate.currentTitle}
              {candidate.currentCompany ? ` · ${candidate.currentCompany}` : ""}
            </Text>
          ) : null}
        </View>

        {contacts.length > 0 ? (
          <Card>
            <View style={{ gap: 14 }}>
              {contacts.map((ct, i) => (
                <Text
                  key={i}
                  onPress={ct.href ? () => Linking.openURL(ct.href!) : undefined}
                  style={styles.contactRow}
                >
                  <Feather name={ct.icon} size={16} color={colors.primary} />
                  <Text style={[styles.contactText, { color: ct.href ? colors.primary : colors.foreground }]}>
                    {"  "}{ct.value}
                  </Text>
                </Text>
              ))}
            </View>
          </Card>
        ) : null}

        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            APPLICATIONS ({applications.length})
          </Text>
          {applications.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              This candidate has no applications.
            </Text>
          ) : (
            applications.map((a) => (
              <Card key={a.id} onPress={() => router.push(`/application/${a.id}`)}>
                <View style={styles.appRow}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.appTitle, { color: colors.foreground }]} numberOfLines={1}>
                      {a.jobTitle ?? "Application"}
                    </Text>
                    <Text style={[styles.appMeta, { color: colors.mutedForeground }]}>
                      Applied {formatDate(a.appliedAt)}
                    </Text>
                  </View>
                  <Badge label={titleCase(a.status)} tone={appStatusTone(a.status)} />
                </View>
              </Card>
            ))
          )}
        </View>

        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            DOCUMENTS ({resumes.length})
          </Text>
          {resumes.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No documents on file.</Text>
          ) : (
            resumes.map((r) => (
              <Card
                key={r.id}
                onPress={r.fileUrl ? () => Linking.openURL(r.fileUrl!) : undefined}
              >
                <View style={styles.appRow}>
                  <View style={[styles.fileIcon, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
                    <Feather name="file-text" size={18} color={colors.mutedForeground} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.appTitle, { color: colors.foreground }]} numberOfLines={1}>
                      {r.fileName}
                    </Text>
                    <Text style={[styles.appMeta, { color: colors.mutedForeground }]}>
                      Version {r.version} · {formatDate(r.createdAt)}
                    </Text>
                  </View>
                  {r.fileUrl ? <Feather name="external-link" size={18} color={colors.mutedForeground} /> : null}
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { alignItems: "center", gap: 8 },
  name: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.4, marginTop: 4 },
  sub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  contactRow: { flexDirection: "row", alignItems: "center" },
  contactText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular" },
  appRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  appTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  appMeta: { fontSize: 13, fontFamily: "Inter_400Regular" },
  fileIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
});
