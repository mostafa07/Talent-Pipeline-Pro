import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListInvitationsQueryKey,
  getListMembersQueryKey,
  useAddMember,
  useCancelInvitation,
  useListInvitations,
  useListMembers,
  useRemoveMember,
  useUpdateMember,
  type Invitation,
  type Member,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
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

import { TabHeader } from "@/components/tab-header";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  formatDate,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/lib/app-context";

const ROLES = ["admin", "recruiter", "interviewer"] as const;
type Role = (typeof ROLES)[number];
const ROLE_FILTERS = ["all", ...ROLES] as const;

export default function TeamScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { activeCompanyId, activeCompany } = useApp();
  const companyId = activeCompanyId ?? 0;
  const isAdmin = activeCompany?.role === "admin";

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<(typeof ROLE_FILTERS)[number]>("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [roleSheet, setRoleSheet] = useState<Member | null>(null);

  const membersQuery = useListMembers(companyId, {
    query: { enabled: !!activeCompanyId, queryKey: getListMembersQueryKey(companyId) },
  });
  const invitationsQuery = useListInvitations(companyId, {
    query: { enabled: !!activeCompanyId && isAdmin, queryKey: getListInvitationsQueryKey(companyId) },
  });

  const addMember = useAddMember();
  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();
  const cancelInvitation = useCancelInvitation();

  const members: Member[] = membersQuery.data ?? [];
  const invitations: Invitation[] = invitationsQuery.data ?? [];
  const bottomPad = (Platform.OS === "web" ? 84 : 64) + insets.bottom + 16;

  const filtered = members.filter((m) => {
    if (roleFilter !== "all" && m.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const name = `${m.firstName ?? ""} ${m.lastName ?? ""}`.toLowerCase();
    return name.includes(q) || (m.email ?? "").toLowerCase().includes(q);
  });

  function invalidate() {
    qc.invalidateQueries({ queryKey: getListMembersQueryKey(companyId) });
    qc.invalidateQueries({ queryKey: getListInvitationsQueryKey(companyId) });
  }

  function changeRole(member: Member, role: Role) {
    setRoleSheet(null);
    if (member.role === role) return;
    if (Platform.OS !== "web") Haptics.selectionAsync();
    updateMember.mutate(
      { companyId, memberId: member.id, data: { role } },
      { onSuccess: invalidate },
    );
  }

  function confirmRemove(member: Member) {
    const name = `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.email || "this member";
    Alert.alert("Remove member", `Remove ${name} from the workspace?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          removeMember.mutate({ companyId, memberId: member.id }, { onSuccess: invalidate }),
      },
    ]);
  }

  function confirmCancelInvite(inv: Invitation) {
    Alert.alert("Cancel invitation", `Cancel the pending invite for ${inv.email}?`, [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel invite",
        style: "destructive",
        onPress: () =>
          cancelInvitation.mutate(
            { companyId, invitationId: inv.id },
            { onSuccess: invalidate },
          ),
      },
    ]);
  }

  function renderBody() {
    if (!activeCompanyId) {
      return (
        <EmptyState
          icon="users"
          title="No workspace selected"
          description="Choose or create a company in Settings to manage its team."
        />
      );
    }
    if (membersQuery.isLoading) return <LoadingState label="Loading team" />;
    if (membersQuery.isError) return <ErrorState onRetry={membersQuery.refetch} />;

    return (
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad, gap: 22 }}
        onScrollBeginDrag={() => {}}
      >
        <View style={styles.controls}>
          <View style={[styles.searchBox, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
            <Feather name="search" size={16} color={colors.mutedForeground} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search team members"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.searchInput, { color: colors.foreground }]}
              testID="team-search"
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {ROLE_FILTERS.map((r) => {
              const active = roleFilter === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setRoleFilter(r)}
                  style={[
                    styles.filterChip,
                    { backgroundColor: active ? colors.primary : colors.secondary, borderRadius: 999 },
                  ]}
                >
                  <Text style={[styles.filterText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                    {r === "all" ? "All" : titleCase(r)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {isAdmin ? (
          <Button label="Invite member" icon="user-plus" onPress={() => setInviteOpen(true)} testID="invite-open" />
        ) : null}

        <View style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            MEMBERS ({filtered.length})
          </Text>
          {filtered.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>
              No members match your filters.
            </Text>
          ) : (
            filtered.map((m) => {
              const name = `${m.firstName ?? ""} ${m.lastName ?? ""}`.trim();
              return (
                <View
                  key={m.id}
                  style={[styles.memberRow, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius + 2 }]}
                >
                  <Avatar first={m.firstName ?? m.email} last={m.lastName} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.memberName, { color: colors.foreground }]} numberOfLines={1}>
                      {name || m.email || "Member"}
                    </Text>
                    {m.email && name ? (
                      <Text style={[styles.memberEmail, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {m.email}
                      </Text>
                    ) : null}
                    <Badge label={titleCase(m.role)} tone={m.role === "admin" ? "primary" : "muted"} />
                  </View>
                  {isAdmin ? (
                    <View style={styles.memberActions}>
                      <Pressable
                        onPress={() => setRoleSheet(m)}
                        testID={`member-role-${m.id}`}
                        style={[styles.iconBtn, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}
                      >
                        <Feather name="edit-2" size={16} color={colors.foreground} />
                      </Pressable>
                      <Pressable
                        onPress={() => confirmRemove(m)}
                        testID={`member-remove-${m.id}`}
                        style={[styles.iconBtn, { backgroundColor: colors.destructive + "22", borderRadius: colors.radius }]}
                      >
                        <Feather name="trash-2" size={16} color={colors.destructive} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        {isAdmin && invitations.length > 0 ? (
          <View style={{ gap: 10 }}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
              PENDING INVITATIONS ({invitations.length})
            </Text>
            {invitations.map((inv) => (
              <View
                key={inv.id}
                style={[styles.memberRow, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius + 2 }]}
              >
                <View style={[styles.inviteIcon, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
                  <Feather name="mail" size={18} color={colors.mutedForeground} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.memberName, { color: colors.foreground }]} numberOfLines={1}>
                    {inv.email}
                  </Text>
                  <Text style={[styles.memberEmail, { color: colors.mutedForeground }]}>
                    {titleCase(inv.role)} · invited {formatDate(inv.createdAt)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => confirmCancelInvite(inv)}
                  testID={`invite-cancel-${inv.id}`}
                  style={[styles.iconBtn, { backgroundColor: colors.destructive + "22", borderRadius: colors.radius }]}
                >
                  <Feather name="x" size={16} color={colors.destructive} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <TabHeader title="Team" subtitle={activeCompany?.name ?? "TalentFlow"} />
      {renderBody()}

      <InviteModal
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        pending={addMember.isPending}
        error={addMember.isError}
        onSubmit={(email, role) =>
          addMember.mutate(
            { companyId, data: { email, role } },
            {
              onSuccess: () => {
                if (Platform.OS !== "web")
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setInviteOpen(false);
                invalidate();
              },
            },
          )
        }
      />

      <RoleSheet
        member={roleSheet}
        onClose={() => setRoleSheet(null)}
        onSelect={(role) => roleSheet && changeRole(roleSheet, role)}
      />
    </View>
  );
}

function InviteModal({
  visible,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (email: string, role: Role) => void;
  pending: boolean;
  error: boolean;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("recruiter");

  React.useEffect(() => {
    if (visible) {
      setEmail("");
      setRole("recruiter");
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: Platform.OS === "web" ? 24 : 16 }]}>
        <View style={styles.modalHead}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Invite member</Text>
          <Pressable onPress={onClose} testID="invite-close" hitSlop={10}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <KeyboardAwareScrollViewCompat
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 18 }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={20}
        >
          <Text style={[styles.intro, { color: colors.mutedForeground }]}>
            Existing TalentFlow users are added immediately. Others receive a pending invitation.
          </Text>
          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="teammate@company.com"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.input, { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius }]}
              testID="invite-email"
              autoFocus
            />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>Role</Text>
            <View style={styles.roleRow}>
              {ROLES.map((r) => {
                const active = role === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setRole(r)}
                    style={[styles.roleChip, { backgroundColor: active ? colors.primary : colors.secondary, borderRadius: 999 }]}
                  >
                    <Text style={[styles.roleText, { color: active ? colors.primaryForeground : colors.foreground }]}>
                      {titleCase(r)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <Button
            label="Send invite"
            icon="send"
            onPress={() => onSubmit(email.trim(), role)}
            disabled={!email.trim()}
            loading={pending}
            testID="invite-submit"
          />
          {error ? (
            <Text style={[styles.errorText, { color: colors.destructive }]}>
              Could not invite this member. Please try again.
            </Text>
          ) : null}
        </KeyboardAwareScrollViewCompat>
      </View>
    </Modal>
  );
}

function RoleSheet({
  member,
  onClose,
  onSelect,
}: {
  member: Member | null;
  onClose: () => void;
  onSelect: (role: Role) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!member} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + 16, borderTopLeftRadius: colors.radius + 8, borderTopRightRadius: colors.radius + 8 }]}
        >
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Change role</Text>
          {ROLES.map((r) => {
            const active = member?.role === r;
            return (
              <Pressable
                key={r}
                onPress={() => onSelect(r)}
                testID={`role-option-${r}`}
                style={[styles.sheetRow, { borderColor: colors.border }]}
              >
                <Text style={[styles.sheetRowText, { color: colors.foreground }]}>{titleCase(r)}</Text>
                {active ? <Feather name="check" size={18} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controls: { gap: 12 },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  filterRow: { gap: 8, paddingVertical: 2 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular" },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderWidth: 1 },
  memberName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  memberEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  memberActions: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  inviteIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  modal: { flex: 1 },
  modalHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  intro: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  input: { height: 46, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular" },
  roleRow: { flexDirection: "row", gap: 8 },
  roleChip: { flex: 1, paddingVertical: 10, alignItems: "center" },
  roleText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: { padding: 16, gap: 4 },
  sheetTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 8 },
  sheetRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  sheetRowText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});
