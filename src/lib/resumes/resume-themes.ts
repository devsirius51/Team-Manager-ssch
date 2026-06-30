/**
 * ATS-safe resume visual themes.
 * Each theme uses standard serif/sans fonts, near-black body text, and subtle accent colors.
 * Picked deterministically per profile + job so teammates on the same link get distinct styling.
 */

export interface ResumeThemeFont {
  /** @fontsource package folder name */
  packageName: string;
  /** @font-face family name */
  family: string;
  /** CSS font-family stack with system fallbacks */
  stack: string;
  files: readonly { file: string; weight: number; style: "normal" | "italic" }[];
}

export interface ResumeThemeColors {
  /** Body text — always near-black for ATS */
  text: string;
  /** Section heading underline */
  headingRule: string;
  /** Hyperlinks only — never used for body text */
  link: string;
}

export interface ResumeTheme {
  id: string;
  label: string;
  font: ResumeThemeFont;
  colors: ResumeThemeColors;
}

const TINOS_FILES = [
  { file: "tinos-latin-400-normal.woff2", weight: 400, style: "normal" as const },
  { file: "tinos-latin-700-normal.woff2", weight: 700, style: "normal" as const },
  { file: "tinos-latin-400-italic.woff2", weight: 400, style: "italic" as const },
  { file: "tinos-latin-700-italic.woff2", weight: 700, style: "italic" as const },
];

const CARLITO_FILES = [
  { file: "carlito-latin-400-normal.woff2", weight: 400, style: "normal" as const },
  { file: "carlito-latin-700-normal.woff2", weight: 700, style: "normal" as const },
  { file: "carlito-latin-400-italic.woff2", weight: 400, style: "italic" as const },
  { file: "carlito-latin-700-italic.woff2", weight: 700, style: "italic" as const },
];

const SOURCE_SERIF_FILES = [
  { file: "source-serif-4-latin-400-normal.woff2", weight: 400, style: "normal" as const },
  { file: "source-serif-4-latin-700-normal.woff2", weight: 700, style: "normal" as const },
  { file: "source-serif-4-latin-400-italic.woff2", weight: 400, style: "italic" as const },
  { file: "source-serif-4-latin-700-italic.woff2", weight: 700, style: "italic" as const },
];

const SOURCE_SANS_FILES = [
  { file: "source-sans-3-latin-400-normal.woff2", weight: 400, style: "normal" as const },
  { file: "source-sans-3-latin-700-normal.woff2", weight: 700, style: "normal" as const },
  { file: "source-sans-3-latin-400-italic.woff2", weight: 400, style: "italic" as const },
  { file: "source-sans-3-latin-700-italic.woff2", weight: 700, style: "italic" as const },
];

/** Curated ATS-friendly combinations — serif + sans, dark text, restrained accents */
export const RESUME_THEMES: readonly ResumeTheme[] = [
  {
    id: "classic-serif",
    label: "Classic serif",
    font: {
      packageName: "tinos",
      family: "Tinos",
      stack: '"Tinos", "Times New Roman", Times, serif',
      files: TINOS_FILES,
    },
    colors: { text: "#000000", headingRule: "#000000", link: "#0563c1" },
  },
  {
    id: "formal-serif",
    label: "Formal serif",
    font: {
      packageName: "source-serif-4",
      family: "Source Serif 4",
      stack: '"Source Serif 4", Georgia, "Times New Roman", serif',
      files: SOURCE_SERIF_FILES,
    },
    colors: { text: "#111111", headingRule: "#334155", link: "#0b5394" },
  },
  {
    id: "modern-sans",
    label: "Modern sans",
    font: {
      packageName: "carlito",
      family: "Carlito",
      stack: '"Carlito", Calibri, "Segoe UI", Arial, sans-serif',
      files: CARLITO_FILES,
    },
    colors: { text: "#111827", headingRule: "#374151", link: "#1d4ed8" },
  },
  {
    id: "clean-sans",
    label: "Clean sans",
    font: {
      packageName: "source-sans-3",
      family: "Source Sans 3",
      stack: '"Source Sans 3", Arial, Helvetica, sans-serif',
      files: SOURCE_SANS_FILES,
    },
    colors: { text: "#0f172a", headingRule: "#475569", link: "#0369a1" },
  },
  {
    id: "navy-serif",
    label: "Navy serif",
    font: {
      packageName: "tinos",
      family: "Tinos",
      stack: '"Tinos", "Times New Roman", Times, serif',
      files: TINOS_FILES,
    },
    colors: { text: "#000000", headingRule: "#1e3a5f", link: "#003d82" },
  },
  {
    id: "charcoal-sans",
    label: "Charcoal sans",
    font: {
      packageName: "carlito",
      family: "Carlito",
      stack: '"Carlito", Calibri, "Segoe UI", Arial, sans-serif',
      files: CARLITO_FILES,
    },
    colors: { text: "#18181b", headingRule: "#52525b", link: "#005a9c" },
  },
] as const;

export const DEFAULT_RESUME_THEME = RESUME_THEMES[0];

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Stable theme for a profile on a given job — different profiles get different styles on the same link. */
export function pickResumeTheme(profileId: string, jobId?: string | null): ResumeTheme {
  const seed = `${profileId.trim()}:${jobId?.trim() ?? ""}`;
  const index = hashSeed(seed) % RESUME_THEMES.length;
  return RESUME_THEMES[index] ?? DEFAULT_RESUME_THEME;
}

export function getResumeThemeById(id: string | null | undefined): ResumeTheme {
  if (!id) return DEFAULT_RESUME_THEME;
  return RESUME_THEMES.find((theme) => theme.id === id) ?? DEFAULT_RESUME_THEME;
}
