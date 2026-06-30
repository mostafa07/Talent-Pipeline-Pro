import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TabHeader } from "@/components/tab-header";
import { Avatar, Badge, Button, LoadingState, titleCase } from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";
import { useAuth } from "@/lib/auth";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { companies, activeCompanyId, setActiveCompanyId, isLoading } = useApp();

  const bottomPad = (Platform.OS === "web" ? 84 : 64) + insets.bottom + 24;

  function selectCompany(id: number) {
    if (id !== activeCompanyId) {
      if (Platform.OS !== "web") Haptics.selectionAsync();
      setActiveCompanyId(id);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <TabHeader title="Settings" subtitle="TalentFlow" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 24 }}>
        <View style={[styles.profile, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius + 4 }]}>
          <Avatar first={user?.firstName} last={user?.lastName} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
              {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Account"}
            </Text>
            {user?.email ? (
              <Text style={[styles.email, { color: colors.mutedForeground }]} numberOfLines={1}>
                {user.email}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>WORKSPACE</Text>
          {isLoading ? (
            <LoadingState />
          ) : companies.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              You are not a member of any company workspace yet.
            </Text>
          ) : (
            <View style={{ gap: 10 }}>
              {companies.map((c) => {
                const active = c.id === activeCompanyId;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => selectCompany(c.id)}
                    testID={`company-${c.id}`}
                    style={({ pressed }) => [
                      styles.companyRow,
                      {
                        backgroundColor: colors.card,
                        borderColor: active ? colors.primary : colors.border,
                        borderRadius: colors.radius + 2,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.companyIcon,
                        { backgroundColor: active ? colors.primary : colors.secondary, borderRadius: colors.radius },
                      ]}
                    >
                      <Feather
                        name="briefcase"
                        size={18}
                        color={active ? colors.primaryForeground : colors.mutedForeground}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.companyName, { color: colors.foreground }]} numberOfLines={1}>
                        {c.name}
                      </Text>
                      {c.role ? <Badge label={titleCase(c.role)} tone={active ? "primary" : "muted"} /> : null}
                    </View>
                    {active ? <Feather name="check-circle" size={20} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <Button label="Log out" icon="log-out" variant="ghost" onPress={logout} testID="logout-button" />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderWidth: 1,
  },
  name: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  email: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  companyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
  companyIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  companyName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
