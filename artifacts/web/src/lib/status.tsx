import React from "react";
import { cn } from "@/lib/utils";

/**
 * Semantic tones shared across the app. Each maps to design-token colors so
 * status chips look consistent and adapt to light/dark automatically. Never
 * hardcode tailwind color-N classes (e.g. bg-green-100) for status — use these.
 */
export type Tone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent"
  | "neutral";

const TONE_SUBTLE: Record<Tone, string> = {
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-info/10 text-info border-info/25",
  accent: "bg-primary/10 text-primary border-primary/25",
  neutral: "bg-muted text-muted-foreground border-border",
};

const TONE_SOLID: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  info: "bg-info",
  accent: "bg-primary",
  neutral: "bg-muted-foreground",
};

/** Subtle chip classes (bg + text + border) for a tone. */
export const toneSubtle = (tone: Tone) => TONE_SUBTLE[tone];

/** Solid fill class for a tone, useful for dots/indicators. */
export const toneDot = (tone: Tone) => TONE_SOLID[tone];

// ---- Domain → tone mappers ------------------------------------------------

export const jobStatusTone = (status: string): Tone =>
  status === "open" ? "success" : status === "closed" ? "danger" : "neutral";

export const screeningTone = (flag: string): Tone =>
  flag === "recommended"
    ? "success"
    : flag === "review"
      ? "warning"
      : flag === "unlikely"
        ? "danger"
        : "neutral";

export const roleTone = (role: string): Tone =>
  role === "admin" ? "accent" : role === "recruiter" ? "info" : "neutral";

export const applicationStatusTone = (status: string): Tone =>
  status === "hired"
    ? "success"
    : status === "rejected"
      ? "danger"
      : status === "active"
        ? "info"
        : "neutral";

export const interviewStatusTone = (status: string): Tone =>
  status === "completed"
    ? "success"
    : status === "scheduled"
      ? "info"
      : status === "cancelled"
        ? "danger"
        : "neutral";

export const emailStatusTone = (status: string): Tone =>
  status === "failed" ? "danger" : status === "queued" ? "warning" : "success";

export const feedbackTone = (recommendation: string): Tone =>
  recommendation === "hire"
    ? "success"
    : recommendation === "no_hire"
      ? "danger"
      : "warning";

// ---- StatusBadge ----------------------------------------------------------

export function StatusBadge({
  tone,
  icon: Icon,
  className,
  children,
}: {
  tone: Tone;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-0.5 text-xs font-medium capitalize",
        toneSubtle(tone),
        className,
      )}
    >
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}
