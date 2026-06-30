import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ResumeTheme } from "@/lib/resumes/resume-themes";

const cssCache = new Map<string, string>();

function resolveFontFilePath(packageName: string, filename: string): string {
  const fromNode = join(
    process.cwd(),
    "node_modules",
    "@fontsource",
    packageName,
    "files",
    filename,
  );
  if (existsSync(fromNode)) return fromNode;

  const fromPublic = join(process.cwd(), "public", "fonts", packageName, filename);
  if (existsSync(fromPublic)) return fromPublic;

  throw new Error(`Resume font file not found: ${packageName}/${filename}`);
}

function readFontBase64(packageName: string, filename: string) {
  return readFileSync(resolveFontFilePath(packageName, filename)).toString("base64");
}

/** Inline @font-face with base64 — required for Puppeteer setContent (no external URLs). */
export function getEmbeddedResumeFontFaceCss(theme: ResumeTheme) {
  const cached = cssCache.get(theme.id);
  if (cached) return cached;

  const rules = theme.font.files.map(({ file, weight, style }) => {
    const data = readFontBase64(theme.font.packageName, file);
    return `@font-face {
  font-family: '${theme.font.family}';
  font-style: ${style};
  font-weight: ${weight};
  font-display: block;
  src: url(data:font/woff2;base64,${data}) format('woff2');
}`;
  });

  const css = rules.join("\n");
  cssCache.set(theme.id, css);
  return css;
}
