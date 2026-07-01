import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetCandidateQueryKey,
  useCreateResume,
  useGetCandidate,
  useParseResume,
  useUpdateCandidate,
  type Application,
  type Candidate,
  type Resume,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Linking,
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
import { ResumeViewer } from "@/components/ResumeViewer";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  appStatusTone,
  formatDate,
  titleCase,
} from "@/components/ui";
import { useColors } from "@/hooks/useColors";
import { getApiBaseUrl } from "@/lib/auth";

export default function CandidateDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const candidateId = Number(id);

  const { data: candidate, isLoading, isError, refetch } = useGetCandidate(candidateId);
  const [editOpen, setEditOpen] = useState(false);
  const [docOpen, setDocOpen] = useState(false);
  const [viewerResume, setViewerResume] = useState<Resume | null>(null);
  const updateCandidate = useUpdateCandidate();
  const createResume = useCreateResume();
  const parseResume = useParseResume();

  function invalidate() {
    qc.invalidateQueries({ queryKey: getGetCandidateQueryKey(candidateId) });
  }

  function openResumeExternally(fileUrl: string) {
    const url = fileUrl.startsWith("/objects/") ? `${getApiBaseUrl()}/api/storage${fileUrl}` : fileUrl;
    Linking.openURL(url);
  }

  function handleParse(resumeId: number) {
    if (parseResume.isPending) return;
    parseResume.mutate(
      { candidateId, resumeId },
      {
        onSuccess: () => {
          if (Platform.OS !== "web")
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          invalidate();
        },
      },
    );
  }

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
          <Button
            label="Edit profile"
            icon="edit-2"
            variant="secondary"
            onPress={() => setEditOpen(true)}
            testID="edit-profile-open"
          />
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
          <Button
            label="Add document"
            icon="upload"
            variant="secondary"
            onPress={() => setDocOpen(true)}
            testID="add-document-open"
          />
          {resumes.length === 0 ? (
            <Text style={[styles.empty, { color: colors.mutedForeground }]}>No documents on file.</Text>
          ) : (
            resumes.map((r) => {
              const hasParsed =
                (r.parsedSkills && r.parsedSkills.length > 0) ||
                (r.parsedTitles && r.parsedTitles.length > 0) ||
                (r.parsedEducation && r.parsedEducation.length > 0) ||
                r.parsedYearsExperience != null;
              const isParsing = parseResume.isPending && parseResume.variables?.resumeId === r.id;
              return (
                <Card key={r.id}>
                  <Pressable
                    style={styles.appRow}
                    onPress={() => setViewerResume(r)}
                    testID={`resume-view-${r.id}`}
                  >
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
                    <Feather name="eye" size={18} color={colors.mutedForeground} />
                    {r.fileUrl ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          openResumeExternally(r.fileUrl!);
                        }}
                        hitSlop={10}
                        testID={`resume-download-${r.id}`}
                      >
                        <Feather name="download" size={18} color={colors.mutedForeground} />
                      </Pressable>
                    ) : null}
                  </Pressable>

                  {hasParsed ? (
                    <View style={[styles.parsedBox, { borderTopColor: colors.border }]}>
                      {r.parsedYearsExperience != null ? (
                        <View style={styles.parsedRow}>
                          <Feather name="briefcase" size={13} color={colors.mutedForeground} />
                          <Text style={[styles.parsedYears, { color: colors.foreground }]}>
                            {r.parsedYearsExperience} yrs experience
                          </Text>
                        </View>
                      ) : null}
                      {r.parsedTitles && r.parsedTitles.length > 0 ? (
                        <View style={styles.chips}>
                          {r.parsedTitles.map((t, i) => (
                            <Badge key={`t-${i}`} label={t} tone="info" />
                          ))}
                        </View>
                      ) : null}
                      {r.parsedSkills && r.parsedSkills.length > 0 ? (
                        <View style={styles.chips}>
                          {r.parsedSkills.map((s, i) => (
                            <Badge key={`s-${i}`} label={s} tone="muted" />
                          ))}
                        </View>
                      ) : null}
                      {r.parsedEducation && r.parsedEducation.length > 0 ? (
                        <View style={{ gap: 4 }}>
                          {r.parsedEducation.map((e, i) => (
                            <View key={`e-${i}`} style={styles.parsedRow}>
                              <Feather name="book" size={13} color={colors.mutedForeground} />
                              <Text style={[styles.parsedEdu, { color: colors.mutedForeground }]}>{e}</Text>
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  <Pressable
                    onPress={() => handleParse(r.id)}
                    disabled={parseResume.isPending}
                    style={[styles.parseBtn, { opacity: parseResume.isPending ? 0.5 : 1 }]}
                    testID={`resume-parse-${r.id}`}
                  >
                    <Feather name="zap" size={14} color={colors.primary} />
                    <Text style={[styles.parseBtnText, { color: colors.primary }]}>
                      {isParsing ? "Parsing..." : hasParsed ? "Re-parse with AI" : "Parse with AI"}
                    </Text>
                  </Pressable>
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>

      <ResumeViewer
        resume={viewerResume}
        visible={viewerResume != null}
        onClose={() => setViewerResume(null)}
      />

      <EditProfileModal
        visible={editOpen}
        candidate={candidate}
        onClose={() => setEditOpen(false)}
        pending={updateCandidate.isPending}
        error={updateCandidate.isError}
        onSubmit={(data) =>
          updateCandidate.mutate(
            { candidateId, data },
            {
              onSuccess: () => {
                if (Platform.OS !== "web")
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setEditOpen(false);
                invalidate();
              },
            },
          )
        }
      />

      <AddDocumentModal
        visible={docOpen}
        onClose={() => setDocOpen(false)}
        pending={createResume.isPending}
        error={createResume.isError}
        onSubmit={(data) =>
          createResume.mutate(
            { candidateId, data },
            {
              onSuccess: () => {
                if (Platform.OS !== "web")
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setDocOpen(false);
                invalidate();
              },
            },
          )
        }
      />
    </View>
  );
}

function ModalShell({
  title,
  onClose,
  closeTestID,
  children,
}: {
  title: string;
  onClose: () => void;
  closeTestID: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.modal, { backgroundColor: colors.background }]}>
      <View style={styles.modalHead}>
        <Text style={[styles.modalTitle, { color: colors.foreground }]}>{title}</Text>
        <Pressable onPress={onClose} testID={closeTestID} hitSlop={10}>
          <Feather name="x" size={22} color={colors.mutedForeground} />
        </Pressable>
      </View>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 18 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
      >
        {children}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  testID,
  required,
  multiline,
  autoCapitalize,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  testID?: string;
  required?: boolean;
  multiline?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "email-address" | "url" | "phone-pad";
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.label, { color: colors.foreground }]}>
        {label}
        {required ? <Text style={{ color: colors.destructive }}> *</Text> : null}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        style={[
          multiline ? styles.textarea : styles.input,
          { color: colors.foreground, backgroundColor: colors.secondary, borderRadius: colors.radius },
        ]}
        testID={testID}
      />
    </View>
  );
}

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  currentTitle: string;
  currentCompany: string;
  location: string;
  linkedinUrl: string;
}

function EditProfileModal({
  visible,
  candidate,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  visible: boolean;
  candidate: Candidate;
  onClose: () => void;
  onSubmit: (data: Record<string, string>) => void;
  pending: boolean;
  error: boolean;
}) {
  const colors = useColors();
  const [form, setForm] = useState<ProfileForm>(emptyForm());

  React.useEffect(() => {
    if (visible) {
      setForm({
        firstName: candidate.firstName ?? "",
        lastName: candidate.lastName ?? "",
        email: candidate.email ?? "",
        phone: candidate.phone ?? "",
        currentTitle: candidate.currentTitle ?? "",
        currentCompany: candidate.currentCompany ?? "",
        location: candidate.location ?? "",
        linkedinUrl: candidate.linkedinUrl ?? "",
      });
    }
  }, [visible, candidate]);

  function set(key: keyof ProfileForm) {
    return (t: string) => setForm((f) => ({ ...f, [key]: t }));
  }

  function submit() {
    const data: Record<string, string> = {};
    (Object.keys(form) as (keyof ProfileForm)[]).forEach((k) => {
      const v = form[k].trim();
      if (v) data[k] = v;
    });
    onSubmit(data);
  }

  const valid = form.firstName.trim() && form.lastName.trim();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ModalShell title="Edit profile" onClose={onClose} closeTestID="edit-profile-close">
        <LabeledInput label="First name" required value={form.firstName} onChangeText={set("firstName")} testID="profile-first" />
        <LabeledInput label="Last name" required value={form.lastName} onChangeText={set("lastName")} testID="profile-last" />
        <LabeledInput label="Email" value={form.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" testID="profile-email" />
        <LabeledInput label="Phone" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" testID="profile-phone" />
        <LabeledInput label="Current title" value={form.currentTitle} onChangeText={set("currentTitle")} testID="profile-title" />
        <LabeledInput label="Current company" value={form.currentCompany} onChangeText={set("currentCompany")} testID="profile-company" />
        <LabeledInput label="Location" value={form.location} onChangeText={set("location")} testID="profile-location" />
        <LabeledInput label="LinkedIn URL" value={form.linkedinUrl} onChangeText={set("linkedinUrl")} autoCapitalize="none" keyboardType="url" testID="profile-linkedin" />
        <Button label="Save changes" icon="check" onPress={submit} disabled={!valid} loading={pending} testID="profile-submit" />
        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>Could not save changes. Please try again.</Text>
        ) : null}
      </ModalShell>
    </Modal>
  );
}

function AddDocumentModal({
  visible,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: { fileName: string; fileUrl?: string; content?: string }) => void;
  pending: boolean;
  error: boolean;
}) {
  const colors = useColors();
  const [fileName, setFileName] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [content, setContent] = useState("");

  React.useEffect(() => {
    if (visible) {
      setFileName("");
      setFileUrl("");
      setContent("");
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <ModalShell title="Add document" onClose={onClose} closeTestID="add-document-close">
        <Text style={[styles.intro, { color: colors.mutedForeground }]}>
          Record a resume or document. Provide a link to the file or paste its text content.
        </Text>
        <LabeledInput label="File name" required value={fileName} onChangeText={setFileName} placeholder="resume.pdf" testID="doc-filename" />
        <LabeledInput label="File URL" value={fileUrl} onChangeText={setFileUrl} placeholder="https://..." autoCapitalize="none" keyboardType="url" testID="doc-url" />
        <LabeledInput label="Content" value={content} onChangeText={setContent} placeholder="Paste resume text (optional)" multiline testID="doc-content" />
        <Button
          label="Save document"
          icon="check"
          onPress={() =>
            onSubmit({
              fileName: fileName.trim(),
              fileUrl: fileUrl.trim() || undefined,
              content: content.trim() || undefined,
            })
          }
          disabled={!fileName.trim()}
          loading={pending}
          testID="doc-submit"
        />
        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>Could not save the document. Please try again.</Text>
        ) : null}
      </ModalShell>
    </Modal>
  );
}

function emptyForm(): ProfileForm {
  return {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    currentTitle: "",
    currentCompany: "",
    location: "",
    linkedinUrl: "",
  };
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
  parsedBox: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  parsedRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  parsedYears: { fontSize: 13, fontFamily: "Inter_500Medium" },
  parsedEdu: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  parseBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  parseBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modal: { flex: 1 },
  modalHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: Platform.OS === "web" ? 24 : 16, paddingBottom: 12 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  intro: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  input: { height: 46, paddingHorizontal: 14, fontSize: 15, fontFamily: "Inter_400Regular" },
  textarea: { minHeight: 100, maxHeight: 220, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", textAlignVertical: "top" },
  error: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
