import { useQueryClient } from "@tanstack/react-query";
import {
  getListCompaniesQueryKey,
  useCreateCompany,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import { Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { Button } from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

export default function CreateCompanyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const { setActiveCompanyId } = useApp();

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");

  const createCompany = useCreateCompany();
  const bottomPad = insets.bottom + 24;

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    createCompany.mutate(
      {
        data: {
          name: trimmed,
          industry: industry.trim() || undefined,
          website: website.trim() || undefined,
        },
      },
      {
        onSuccess: async (company) => {
          if (Platform.OS !== "web")
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          await qc.refetchQueries({ queryKey: getListCompaniesQueryKey() });
          setActiveCompanyId(company.id);
          router.back();
        },
      },
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "New workspace" }} />
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 20 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
      >
        <Text style={[styles.intro, { color: colors.mutedForeground }]}>
          Create a company workspace to manage jobs, candidates, and your hiring
          pipeline. You will be added as an admin.
        </Text>

        <Field label="Company name" required colors={colors}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Acme Inc."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, inputStyle(colors)]}
            testID="company-name-input"
            autoFocus
          />
        </Field>

        <Field label="Industry" colors={colors}>
          <TextInput
            value={industry}
            onChangeText={setIndustry}
            placeholder="Technology"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, inputStyle(colors)]}
            testID="company-industry-input"
          />
        </Field>

        <Field label="Website" colors={colors}>
          <TextInput
            value={website}
            onChangeText={setWebsite}
            placeholder="https://acme.com"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            keyboardType="url"
            style={[styles.input, inputStyle(colors)]}
            testID="company-website-input"
          />
        </Field>

        <Button
          label="Create workspace"
          icon="plus"
          onPress={submit}
          disabled={!name.trim()}
          loading={createCompany.isPending}
          testID="create-company-submit"
        />
        {createCompany.isError ? (
          <Text style={[styles.error, { color: colors.destructive }]}>
            Could not create workspace. Please try again.
          </Text>
        ) : null}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function inputStyle(colors: ReturnType<typeof useColors>) {
  return {
    color: colors.foreground,
    backgroundColor: colors.secondary,
    borderRadius: colors.radius,
  };
}

export function Field({
  label,
  required,
  colors,
  children,
}: {
  label: string;
  required?: boolean;
  colors: ReturnType<typeof useColors>;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.label, { color: colors.foreground }]}>
        {label}
        {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  intro: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  input: {
    height: 46,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  error: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
