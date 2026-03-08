export type AccentColorKey =
  | "coral" | "blue" | "purple" | "green" | "orange" | "teal"
  | "rose" | "pink" | "fuchsia" | "violet"
  | "indigo" | "sky" | "cyan"
  | "emerald" | "lime" | "yellow"
  | "amber" | "red" | "slate";

export const ACCENT_PRESETS: Record<AccentColorKey, { main: string; dark: string; light: string }> = {
  coral: { main: "#E94560", dark: "#FF6B81", light: "#E94560" },
  red: { main: "#DC2626", dark: "#F87171", light: "#DC2626" },
  rose: { main: "#E11D48", dark: "#FB7185", light: "#E11D48" },
  pink: { main: "#EC4899", dark: "#F472B6", light: "#EC4899" },
  fuchsia: { main: "#D946EF", dark: "#E879F9", light: "#D946EF" },
  purple: { main: "#8B5CF6", dark: "#A78BFA", light: "#8B5CF6" },
  violet: { main: "#7C3AED", dark: "#A78BFA", light: "#7C3AED" },
  indigo: { main: "#6366F1", dark: "#818CF8", light: "#6366F1" },
  blue: { main: "#3B82F6", dark: "#60A5FA", light: "#3B82F6" },
  sky: { main: "#0EA5E9", dark: "#38BDF8", light: "#0EA5E9" },
  cyan: { main: "#06B6D4", dark: "#22D3EE", light: "#06B6D4" },
  teal: { main: "#14B8A6", dark: "#2DD4BF", light: "#14B8A6" },
  emerald: { main: "#059669", dark: "#34D399", light: "#059669" },
  green: { main: "#10B981", dark: "#34D399", light: "#10B981" },
  lime: { main: "#84CC16", dark: "#A3E635", light: "#84CC16" },
  yellow: { main: "#EAB308", dark: "#FACC15", light: "#EAB308" },
  amber: { main: "#F59E0B", dark: "#FBBF24", light: "#F59E0B" },
  orange: { main: "#F97316", dark: "#FB923C", light: "#F97316" },
  slate: { main: "#64748B", dark: "#94A3B8", light: "#64748B" },
};

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

function darken(hex: string, amount: number) {
  const { r, g, b } = hexToRgb(hex);
  const f = 1 - amount;
  const nr = Math.round(r * f);
  const ng = Math.round(g * f);
  const nb = Math.round(b * f);
  return `#${nr.toString(16).padStart(2, "0")}${ng.toString(16).padStart(2, "0")}${nb.toString(16).padStart(2, "0")}`;
}

function lighten(hex: string, amount: number) {
  const { r, g, b } = hexToRgb(hex);
  const nr = Math.round(r + (255 - r) * amount);
  const ng = Math.round(g + (255 - g) * amount);
  const nb = Math.round(b + (255 - b) * amount);
  return `#${nr.toString(16).padStart(2, "0")}${ng.toString(16).padStart(2, "0")}${nb.toString(16).padStart(2, "0")}`;
}

export function buildColors(accent: AccentColorKey = "coral") {
  const preset = ACCENT_PRESETS[accent];
  const accentLight = preset.light;
  const accentDark = preset.dark;
  const accentDarker = darken(accentLight, 0.2);
  const accentLighter = lighten(accentDark, 0.15);

  return {
    light: {
      primary: "#1A1A2E",
      accent: accentLight,
      background: "#F5F5F7",
      surface: "#FFFFFF",
      surfaceElevated: "#FFFFFF",
      text: "#1A1A2E",
      textSecondary: "#6B7280",
      textTertiary: "#9CA3AF",
      border: "#E5E7EB",
      borderLight: "#F3F4F6",
      success: "#10B981",
      warning: "#F59E0B",
      error: "#EF4444",
      tint: accentLight,
      tabIconDefault: "#9CA3AF",
      tabIconSelected: accentLight,
      cardTitle: "#7C3F00",
      cardSubtitle: "#3556A8",
      cardMeta: "#5C6D9A",
      cardPrice: accentDarker,
      cardSoftBadge: "#FCE7CC",
      cardSoftBorder: "#E7D5B4",
      overlay: "rgba(26, 26, 46, 0.6)",
      cardShadow: "rgba(0,0,0,0.08)",
      star: "#F59E0B",
      accentGradientStart: accentLight,
      accentGradientEnd: accentDarker,
    },
    dark: {
      primary: accentDark,
      accent: accentDark,
      background: "#0F0F23",
      surface: "#1A1A2E",
      surfaceElevated: "#22223B",
      text: "#F9FAFB",
      textSecondary: "#9CA3AF",
      textTertiary: "#6B7280",
      border: "#374151",
      borderLight: "#1F2937",
      success: "#10B981",
      warning: "#F59E0B",
      error: "#EF4444",
      tint: accentDark,
      tabIconDefault: "#6B7280",
      tabIconSelected: accentDark,
      cardTitle: "#FFDDB0",
      cardSubtitle: "#B8C6FF",
      cardMeta: "#C6D1FF",
      cardPrice: accentLighter,
      cardSoftBadge: "#2B3650",
      cardSoftBorder: "#425072",
      overlay: "rgba(0, 0, 0, 0.7)",
      cardShadow: "rgba(0,0,0,0.3)",
      star: "#F59E0B",
      accentGradientStart: accentDark,
      accentGradientEnd: darken(accentDark, 0.25),
    },
  };
}

const Colors = buildColors("coral");

export type AppColors = (typeof Colors)["light"];
export type ResolvedThemeName = "light" | "dark";

export default Colors;
