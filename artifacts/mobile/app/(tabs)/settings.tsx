import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListCompaniesQueryKey,
  useUpdateCompany,
  type Company,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { TabHeader } from "@/components/tab-header";
import { Avatar, Badge, Button, LoadingState, titleCase } from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";
import { useAuth } from "@/lib/auth";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, logout } = useAuth();
  const { companies, activeCompany, activeCompanyId, setActiveCompanyId, isLoading } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const updateCompany = useUpdateCompany();
  const isAdmin = activeCompany?.role === "admin";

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
              You are not a member of any company workspace yet. Create one to get started.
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
                      <View style={styles.companyBadges}>
                        {c.isDemo ? <Badge label="Demo" tone="info" /> : null}
                        {c.role ? <Badge label={titleCase(c.role)} tone={active ? "primary" : "muted"} /> : null}
                        <Badge
                          label={c.plan === "pro" ? "PRO" : "Free"}
                          tone={c.plan === "pro" ? "success" : "muted"}
                        />
                      </View>
                    </View>
                    {active ? <Feather name="check-circle" size={20} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
          <Button
            label="New workspace"
            icon="plus"
            variant="secondary"
            onPress={() => router.push("/create-company")}
            testID="new-workspace-button"
          />
          {activeCompany && isAdmin ? (
            <Button
              label="Edit workspace details"
              icon="edit-2"
              variant="ghost"
              onPress={() => setEditOpen(true)}
              testID="edit-company-open"
            />
          ) : null}
        </View>

        <Button label="Log out" icon="log-out" variant="ghost" onPress={logout} testID="logout-button" />
      </ScrollView>

      {activeCompany ? (
        <EditCompanyModal
          visible={editOpen}
          company={activeCompany}
          onClose={() => setEditOpen(false)}
          pending={updateCompany.isPending}
          error={updateCompany.isError}
          onSubmit={(data) =>
            updateCompany.mutate(
              { companyId: activeCompany.id, data },
              {
                onSuccess: () => {
                  if (Platform.OS !== "web")
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  setEditOpen(false);
                  qc.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
                },
              },
            )
          }
        />
      ) : null}
    </View>
  );
}

function EditCompanyModal({
  visible,
  company,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  visible: boolean;
  company: Company;
  onClose: () => void;
  onSubmit: (data: Record<string, string>) => void;
  pending: boolean;
  error: boolean;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  React.useEffect(() => {
    if (visible) {
      setName(company.name ?? "");
      setIndustry(company.industry ?? "");
      setWebsite(company.website ?? "");
      setLogoUrl(company.logoUrl ?? "");
    }
  }, [visible, company]);

  function submit() {
    const data: Record<string, string> = {};
    if (name.trim()) data.name = name.trim();
    if (industry.trim()) data.industry = industry.trim();
    if (website.trim()) data.website = website.trim();
    if (logoUrl.trim()) data.logoUrl = logoUrl.trim();
    onSubmit(data);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={[styles.modal, { backgroundColor: colors.background }]}>
        <View style={styles.modalHead}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Edit workspace</Text>
          <Pressable onPress={onClose} testID="edit-company-close" hitSlop={10}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <KeyboardAwareScrollViewCompat
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 18 }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          <Field label="Company name" required colors={colors}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Acme Inc."
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, fieldStyle(colors)]}
              testID="company-edit-name"
            />
          </Field>
          <Field label="Industry" colors={colors}>
            <TextInput
              value={industry}
              onChangeText={setIndustry}
              placeholder="Technology"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, fieldStyle(colors)]}
              testID="company-edit-industry"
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
              style={[styles.input, fieldStyle(colors)]}
              testID="company-edit-website"
            />
          </Field>
          <Field label="Logo URL" colors={colors}>
            <TextInput
              value={logoUrl}
              onChangeText={setLogoUrl}
              placeholder="https://acme.com/logo.png"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              keyboardType="url"
              style={[styles.input, fieldStyle(colors)]}
              testID="company-edit-logo"
            />
          </Field>
          <Button
            label="Save changes"
            icon="check"
            onPress={submit}
            disabled={!name.trim()}
            loading={pending}
            testID="company-edit-submit"
          />
          {error ? (
            <Text style={[styles.error, { color: colors.destructive }]}>
              Could not save changes. Please try again.
            </Text>
          ) : null}
        </KeyboardAwareScrollViewCompat>
      </View>
    </Modal>
  );
}

function fieldStyle(colors: ReturnType<typeof useColors>) {
  return {
    color: colors.foreground,
    backgroundColor: colors.secondary,
    borderRadius: colors.radius,
  };
}

function Field({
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
  modal: { flex: 1 },
  modalHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: Platform.OS === "web" ? 24 : 16, paddingBottom: 12 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  input: { height: 46, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular" },
  error: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  companyBadges: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
});
