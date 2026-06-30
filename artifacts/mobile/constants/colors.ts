/**
 * Semantic design tokens for the TalentFlow mobile app.
 *
 * These mirror the sibling web artifact (artifacts/web/src/index.css) so both
 * apps share one visual identity. HSL values from the web --tokens were
 * converted to hex. The useColors() hook switches between light/dark based on
 * the device appearance.
 */

const colors = {
  light: {
    // Legacy aliases
    text: "#100f13",
    tint: "#7c3bed",

    background: "#fcfcfd",
    foreground: "#100f13",

    card: "#ffffff",
    cardForeground: "#100f13",

    primary: "#7c3bed",
    primaryForeground: "#ffffff",

    secondary: "#f4f4f6",
    secondaryForeground: "#1d1d20",

    muted: "#f4f4f6",
    mutedForeground: "#6b6b75",

    accent: "#f2ecfd",
    accentForeground: "#3f1f7a",

    destructive: "#ee4444",
    destructiveForeground: "#ffffff",

    success: "#16a34a",
    warning: "#d97706",
    info: "#2563eb",

    border: "#e3e3e8",
    input: "#e3e3e8",
  },

  dark: {
    // Legacy aliases
    text: "#f5f5f5",
    tint: "#9d66f4",

    background: "#16212c",
    foreground: "#f5f5f5",

    card: "#1d2a35",
    cardForeground: "#f5f5f5",

    primary: "#9d66f4",
    primaryForeground: "#100f15",

    secondary: "#2b3946",
    secondaryForeground: "#f5f5f5",

    muted: "#2b3946",
    mutedForeground: "#a1afba",

    accent: "#412f6a",
    accentForeground: "#dac6fc",

    destructive: "#df4040",
    destructiveForeground: "#ffffff",

    success: "#4ade80",
    warning: "#fbbf24",
    info: "#60a5fa",

    border: "#313e49",
    input: "#374653",
  },

  // Border radius (px). Synced from web --radius (0.65rem ~= 10px).
  radius: 10,
};

export default colors;
