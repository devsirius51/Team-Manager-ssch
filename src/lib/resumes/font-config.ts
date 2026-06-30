/** Self-hosted Tinos (Times-like serif) — used by preview and PDF export. */
export const RESUME_FONT_FAMILY = "Tinos";

export const RESUME_FONT = `"${RESUME_FONT_FAMILY}", "Times New Roman", Times, serif`;

export const RESUME_FONT_FILES = [
  { file: "tinos-latin-400-normal.woff2", weight: 400, style: "normal" },
  { file: "tinos-latin-700-normal.woff2", weight: 700, style: "normal" },
  { file: "tinos-latin-400-italic.woff2", weight: 400, style: "italic" },
  { file: "tinos-latin-700-italic.woff2", weight: 700, style: "italic" },
] as const;

export const RESUME_PREVIEW_FONT_FACE_CSS = RESUME_FONT_FILES.map(
  ({ file, weight, style }) => `@font-face {
  font-family: '${RESUME_FONT_FAMILY}';
  font-style: ${style};
  font-weight: ${weight};
  font-display: swap;
  src: url('/fonts/tinos/${file}') format('woff2');
}`,
).join("\n");
