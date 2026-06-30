import { Feather } from "@expo/vector-icons";
import React, { type ReactNode } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

export function TabHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeCompany } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View>
      <View
        style={[
          styles.container,
          {
            paddingTop: topPad + 8,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.left}>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {subtitle.toUpperCase()}
            </Text>
          ) : null}
          <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
        </View>
        {right ? <View>{right}</View> : null}
      </View>
      {activeCompany?.isDemo ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.secondary, borderBottomColor: colors.border },
          ]}
        >
          <Feather name="info" size={14} color={colors.mutedForeground} style={styles.bannerIcon} />
          <Text style={[styles.bannerText, { color: colors.mutedForeground }]}>
            You're in the shared Demo workspace. Anyone signed in can see and edit changes here. Create your own workspace for private work.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: {
    gap: 2,
    flex: 1,
  },
  subtitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bannerIcon: {
    marginTop: 1,
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: "Inter_500Medium",
  },
});
