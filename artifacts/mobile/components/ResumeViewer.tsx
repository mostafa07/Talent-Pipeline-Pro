import { Feather } from "@expo/vector-icons";
import type { Resume } from "@workspace/api-client-react";
import React, { useEffect, useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge, formatDate } from "@/components/ui";
import { PdfView } from "@/components/PdfView";
import { useColors } from "@/hooks/useColors";
import { getApiBaseUrl } from "@/lib/auth";

function resolveFileUrl(fileUrl: string): string {
  return fileUrl.startsWith("/objects/")
    ? `${getApiBaseUrl()}/api/storage${fileUrl}`
    : fileUrl;
}

function isPdf(fileName: string, fileUrl: string | null | undefined): boolean {
  const target = `${fileName} ${fileUrl ?? ""}`.toLowerCase();
  return target.includes(".pdf");
}

export function ResumeViewer({
  resume,
  visible,
  onClose,
}: {
  resume: Resume | null;
  visible: boolean;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [pdfFailed, setPdfFailed] = useState(false);

  useEffect(() => {
    if (visible) setPdfFailed(false);
  }, [visible, resume?.id]);

  const fileUrl = resume?.fileUrl ? resolveFileUrl(resume.fileUrl) : null;
  const pdf = resume ? isPdf(resume.fileName, resume.fileUrl) : false;
  const showPdf = !!fileUrl && pdf && !pdfFailed;
  const content = resume?.content?.trim() ?? "";
  const showText = !showPdf && content.length > 0;
  const canDownload = !!fileUrl;

  const topPad = Platform.OS === "web" ? Math.max(insets.top, 12) : insets.top;

  function openExternally() {
    if (fileUrl) Linking.openURL(fileUrl);
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={[styles.head, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
              {resume?.fileName ?? "Document"}
            </Text>
            {resume ? (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                Version {resume.version} · {formatDate(resume.createdAt)}
              </Text>
            ) : null}
          </View>
          {canDownload ? (
            <Pressable
              onPress={openExternally}
              hitSlop={10}
              style={styles.headBtn}
              testID="resume-viewer-download"
            >
              <Feather name="download" size={20} color={colors.foreground} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={styles.headBtn}
            testID="resume-viewer-close"
          >
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          {showPdf ? (
            <PdfView uri={fileUrl!} onError={() => setPdfFailed(true)} />
          ) : showText ? (
            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
            >
              <Text style={[styles.body, { color: colors.foreground }]}>{content}</Text>
            </ScrollView>
          ) : (
            <View style={styles.emptyWrap}>
              <Feather name="file-minus" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                This document can&apos;t be previewed here.
              </Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                {pdfFailed
                  ? "The file failed to load in the viewer."
                  : fileUrl
                    ? "No inline preview is available for this file type and no extracted text was found."
                    : "No file is attached and no extracted text is available."}
                {canDownload ? " You can open it in your browser instead." : ""}
              </Text>
              {canDownload ? (
                <Pressable
                  onPress={openExternally}
                  style={[
                    styles.openBtn,
                    { backgroundColor: colors.primary, borderRadius: colors.radius },
                  ]}
                  testID="resume-viewer-open-external"
                >
                  <Feather name="external-link" size={16} color={colors.primaryForeground} />
                  <Text style={[styles.openBtnText, { color: colors.primaryForeground }]}>
                    Open externally
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>

        {resume && hasParsedDetails(resume) ? (
          <View
            style={[
              styles.parsedBar,
              {
                borderTopColor: colors.border,
                backgroundColor: colors.background,
                paddingBottom: insets.bottom + 12,
              },
            ]}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {resume.parsedYearsExperience != null ? (
                <Badge label={`${resume.parsedYearsExperience} yrs`} tone="info" />
              ) : null}
              {(resume.parsedTitles ?? []).map((t, i) => (
                <Badge key={`t-${i}`} label={t} tone="info" />
              ))}
              {(resume.parsedSkills ?? []).map((s, i) => (
                <Badge key={`s-${i}`} label={s} tone="muted" />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function hasParsedDetails(r: Resume): boolean {
  return (
    (r.parsedSkills != null && r.parsedSkills.length > 0) ||
    (r.parsedTitles != null && r.parsedTitles.length > 0) ||
    r.parsedYearsExperience != null
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headBtn: { padding: 4 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 13, fontFamily: "Inter_400Regular" },
  body: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 8,
  },
  openBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  parsedBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  chips: { gap: 6, flexDirection: "row", alignItems: "center", paddingRight: 16 },
});
