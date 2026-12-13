export type ThemeColors = {
  /** Buttons. Must pass 4.5:1 contrast with white text. */
  primary: string;
  /** Mascot body, progress bar. */
  main: string;
  /** Button shadow, icons. */
  dark: string;
  /** Mascot details (glasses, bowtie). */
  deeper: string;
  /** Mascot belly. */
  light: string;
  /** Selected answer background. */
  tint: string;
};

export type Theme = ThemeColors & { id: ThemeId; label: string };

export const THEMES = [
  { id: "blue", label: "Blue", primary: "#2563EB", main: "#3B82F6", dark: "#1D4ED8", deeper: "#1E3A8A", light: "#DBEAFE", tint: "#EAF1FF" },
  { id: "purple", label: "Purple", primary: "#7C3AED", main: "#8B5CF6", dark: "#6D28D9", deeper: "#4C1D95", light: "#EDE9FE", tint: "#F3EFFF" },
  { id: "green", label: "Green", primary: "#15803D", main: "#22C55E", dark: "#166534", deeper: "#14532D", light: "#DCFCE7", tint: "#EEFBF2" },
  { id: "orange", label: "Orange", primary: "#C2410C", main: "#F97316", dark: "#9A3412", deeper: "#7C2D12", light: "#FFEDD5", tint: "#FFF5EB" },
  { id: "teal", label: "Teal", primary: "#0F766E", main: "#14B8A6", dark: "#115E59", deeper: "#134E4A", light: "#CCFBF1", tint: "#EFFCFA" },
  { id: "rose", label: "Rose", primary: "#BE123C", main: "#F43F5E", dark: "#9F1239", deeper: "#881337", light: "#FFE4E6", tint: "#FFF1F3" },
] as const satisfies ReadonlyArray<ThemeColors & { id: string; label: string }>;

export type ThemeId = (typeof THEMES)[number]["id"];

export const THEME_IDS = THEMES.map((t) => t.id) as [ThemeId, ...ThemeId[]];

export function getTheme(id: string | null | undefined): Theme {
  return (THEMES.find((t) => t.id === id) ?? THEMES[0]) as Theme;
}

export function themeCssVars(t: ThemeColors): Record<string, string> {
  return {
    "--c-primary": t.primary,
    "--c-main": t.main,
    "--c-dark": t.dark,
    "--c-deeper": t.deeper,
    "--c-light": t.light,
    "--c-tint": t.tint,
  };
}
