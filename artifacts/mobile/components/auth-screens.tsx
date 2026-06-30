import { Feather } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";

export function BootScreen() {
  const colors = useColors();
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View
      style={[
        styles.fill,
        {
          backgroundColor: colors.background,
          paddingTop: topPad,
          paddingBottom: bottomPad + 24,
        },
      ]}
    >
      <View style={styles.hero}>
        <View
          style={[
            styles.logo,
            { backgroundColor: colors.primary, borderRadius: 22 },
          ]}
        >
          <Feather name="git-merge" size={34} color={colors.primaryForeground} />
        </View>
        <Text style={[styles.brand, { color: colors.foreground }]}>TalentFlow</Text>
        <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
          Manage candidates and your hiring pipeline on the go.
        </Text>
      </View>

      <View style={styles.footer}>
        <Button label="Log in" icon="log-in" onPress={login} testID="login-button" />
        <Text style={[styles.fine, { color: colors.mutedForeground }]}>
          Sign in to access your company workspaces.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  hero: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  logo: {
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  brand: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 300,
  },
  footer: {
    width: "100%",
    gap: 14,
    alignItems: "center",
  },
  fine: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
