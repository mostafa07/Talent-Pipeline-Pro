import { Feather } from "@expo/vector-icons";
import React, { type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useColors } from "@/hooks/useColors";

type Colors = ReturnType<typeof useColors>;

export function initials(first?: string | null, last?: string | null): string {
  const a = (first ?? "").trim();
  const b = (last ?? "").trim();
  const out = `${a.charAt(0)}${b.charAt(0)}`.toUpperCase();
  return out || "?";
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function relativeTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export function titleCase(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

type ToneKey =
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "muted";

function toneColors(colors: Colors, tone: ToneKey): { bg: string; fg: string } {
  switch (tone) {
    case "success":
      return { bg: colors.success + "22", fg: colors.success };
    case "warning":
      return { bg: colors.warning + "22", fg: colors.warning };
    case "destructive":
      return { bg: colors.destructive + "22", fg: colors.destructive };
    case "info":
      return { bg: colors.info + "22", fg: colors.info };
    case "primary":
      return { bg: colors.accent, fg: colors.accentForeground };
    default:
      return { bg: colors.secondary, fg: colors.mutedForeground };
  }
}

export function jobStatusTone(status?: string | null): ToneKey {
  switch (status) {
    case "open":
      return "success";
    case "closed":
      return "muted";
    case "draft":
      return "warning";
    default:
      return "muted";
  }
}

export function appStatusTone(status?: string | null): ToneKey {
  switch (status) {
    case "active":
      return "info";
    case "hired":
      return "success";
    case "rejected":
      return "destructive";
    case "withdrawn":
      return "muted";
    default:
      return "muted";
  }
}

export function recommendationTone(rec?: string | null): ToneKey {
  switch (rec) {
    case "hire":
      return "success";
    case "no_hire":
      return "destructive";
    case "maybe":
      return "warning";
    default:
      return "muted";
  }
}

export function Badge({
  label,
  tone = "muted",
}: {
  label: string;
  tone?: ToneKey;
}) {
  const colors = useColors();
  const { bg, fg } = toneColors(colors, tone);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  testID?: string;
}) {
  const colors = useColors();
  const content = (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius + 4,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => (pressed ? { opacity: 0.7 } : undefined)}
    >
      {content}
    </Pressable>
  );
}

export function Avatar({
  first,
  last,
  size = 44,
}: {
  first?: string | null;
  last?: string | null;
  size?: number;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.accent,
        },
      ]}
    >
      <Text
        style={{
          color: colors.accentForeground,
          fontFamily: "Inter_600SemiBold",
          fontSize: size * 0.36,
        }}
      >
        {initials(first, last)}
      </Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
  loading,
  testID,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "destructive" | "ghost";
  icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const isDisabled = disabled || loading;

  let bg = colors.primary;
  let fg = colors.primaryForeground;
  let borderColor = "transparent";
  if (variant === "secondary") {
    bg = colors.secondary;
    fg = colors.foreground;
  } else if (variant === "destructive") {
    bg = colors.destructive;
    fg = colors.destructiveForeground;
  } else if (variant === "ghost") {
    bg = "transparent";
    fg = colors.primary;
    borderColor = colors.border;
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === "ghost" ? 1 : 0,
          borderRadius: colors.radius,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon ? <Feather name={icon} size={16} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const colors = useColors();
  return (
    <View style={styles.centerFill}>
      <ActivityIndicator color={colors.primary} />
      {label ? (
        <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = "inbox",
  title,
  description,
}: {
  icon?: keyof typeof Feather.glyphMap;
  title: string;
  description?: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.centerFill}>
      <View
        style={[
          styles.emptyIcon,
          { backgroundColor: colors.secondary, borderRadius: 999 },
        ]}
      >
        <Feather name={icon} size={26} color={colors.mutedForeground} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
        {title}
      </Text>
      {description ? (
        <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.centerFill}>
      <View
        style={[
          styles.emptyIcon,
          { backgroundColor: colors.destructive + "22", borderRadius: 999 },
        ]}
      >
        <Feather name="alert-triangle" size={26} color={colors.destructive} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
        Something went wrong
      </Text>
      <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
        {message ?? "Unable to load. Please try again."}
      </Text>
      {onRetry ? (
        <View style={{ marginTop: 16 }}>
          <Button label="Retry" icon="refresh-cw" onPress={onRetry} variant="secondary" />
        </View>
      ) : null}
    </View>
  );
}

export function StatPill({
  value,
  label,
}: {
  value: number | string;
  label: string;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.statPill,
        { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius + 2 },
      ]}
    >
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  card: {
    borderWidth: 1,
    padding: 16,
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  buttonText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  centerFill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 32,
    gap: 6,
  },
  stateText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  statPill: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 2,
  },
  statValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
