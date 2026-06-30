/**
 * Resume document styling — see docs/resume-format.md
 */

import { getEmbeddedResumeFontFaceCss } from "@/server/resumes/resume-fonts";
import { DEFAULT_RESUME_THEME, type ResumeTheme } from "@/lib/resumes/resume-themes";
import { RESUME_FONT } from "@/lib/resumes/font-config";

export { RESUME_FONT } from "@/lib/resumes/font-config";

/** Section headings on generated resumes (ALL CAPS in HTML). */
export const RESUME_SECTION_TITLES = {
  summary: "SUMMARY",
  skills: "SKILLS",
  experience: "EXPERIENCE",
  education: "EDUCATION",
} as const;

/** Standard US letter margins — docs/resume-format.md §3 */
export const RESUME_PAGE_MARGIN = "1in";

const RESUME_PDF_PRINT_CSS = `
@page {
  size: letter;
  margin: ${RESUME_PAGE_MARGIN};
}
html, body {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
ul.resume-bullets {
  padding-left: 24pt;
  margin-left: 0;
}
table.resume-role-table {
  table-layout: fixed;
  width: 100%;
}
td.resume-right {
  overflow-wrap: break-word;
}
a {
  overflow-wrap: anywhere;
}
`;

export const RESUME_DOCUMENT_CSS = `
body {
  font-family: ${RESUME_FONT};
  margin: ${RESUME_PAGE_MARGIN};
  color: #000;
}
h1 {
  font-family: ${RESUME_FONT};
  font-size: 20pt;
  font-weight: bold;
  text-align: center;
  margin: 0 0 6pt 0;
}
p.resume-contact {
  font-family: ${RESUME_FONT};
  font-size: 10pt;
  text-align: center;
  margin: 0 0 14pt 0;
}
h2.resume-section {
  font-family: ${RESUME_FONT};
  font-size: 11pt;
  font-weight: bold;
  text-align: left;
  text-transform: uppercase;
  margin: 14pt 0 6pt 0;
  border-bottom: 1px solid #000;
  padding-bottom: 3pt;
}
p.resume-summary {
  font-family: ${RESUME_FONT};
  font-size: 11pt;
  text-align: left;
  margin: 0 0 8pt 0;
  line-height: 1.35;
}
table.resume-role-table {
  width: 100%;
  border-collapse: collapse;
  margin: 10pt 0 4pt 0;
}
table.resume-role-table td {
  font-family: ${RESUME_FONT};
  font-size: 11pt;
  vertical-align: top;
  padding: 0;
  border: none;
}
td.resume-left {
  text-align: left;
  width: 70%;
}
td.resume-right {
  text-align: right;
  width: 30%;
}
ul.resume-bullets {
  font-family: ${RESUME_FONT};
  font-size: 11pt;
  margin: 0 0 8pt 0;
  padding-left: 18pt;
  line-height: 1.35;
  list-style-type: disc;
}
p.resume-competency {
  font-family: ${RESUME_FONT};
  font-size: 11pt;
  margin: 0 0 3pt 0;
  line-height: 1.35;
}
ul.resume-bullets li {
  margin: 0 0 4pt 0;
}
p.resume-edu-note {
  font-family: ${RESUME_FONT};
  font-size: 11pt;
  margin: 0 0 8pt 0;
}
a {
  color: #0563c1;
  text-decoration: underline;
}
`;

/** Remove work mode labels from location cells, e.g. "Boston, MA (Remote)" → "Boston, MA". */
export function stripWorkModeFromResumeHtml(html: string) {
  let result = html.replace(/\s*\((?:Remote|On-?\s*site|Hybrid)\)/gi, "");
  result = result.replace(/>\s*(?:Remote|On-?\s*site|Hybrid),\s*/gi, "> ");
  result = result.replace(/,\s*(?:Remote|On-?\s*site|Hybrid)(?=\s*<)/gi, "");
  return result;
}

/** Replace AI-style em dashes in resume prose; preserves en-dashes in date ranges (–). */
export function stripEmDashesFromResumeHtml(html: string) {
  let result = html.replace(/\s*(?:&mdash;|\u2014)\s*/gi, ", ");
  result = result.replace(/,\s*,+/g, ",");
  result = result.replace(/,\s*([.!?])/g, "$1");
  return result;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatContactLinkedIn(url: string) {
  const trimmed = url.trim();
  const display = trimmed
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "");
  return `<a href="${escapeHtml(trimmed)}">${escapeHtml(display)}</a>`;
}

export function buildResumeHeaderHtml(profile: {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  linkedinUrl: string | null;
}) {
  const contactParts: string[] = [];
  if (profile.city || profile.state) {
    contactParts.push(escapeHtml([profile.city, profile.state].filter(Boolean).join(", ")));
  }
  if (profile.email) contactParts.push(escapeHtml(profile.email));
  if (profile.phone) contactParts.push(escapeHtml(profile.phone));
  if (profile.linkedinUrl) {
    contactParts.push(formatContactLinkedIn(profile.linkedinUrl));
  }

  const name = escapeHtml(
    [profile.firstName, profile.lastName].filter(Boolean).join(" "),
  );
  return `<h1>${name}</h1>\n<p class="resume-contact">${contactParts.join(" • ")}</p>`;
}

/** Remove characters that break OOXML / Word. */
export function stripInvalidXmlCharacters(html: string) {
  return html.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,
    "",
  );
}

/** Escape bare ampersands while preserving existing entities. */
export function escapeBareAmpersandsInHtml(html: string) {
  return html.replace(
    /&(?!(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-fA-F]+);)/g,
    "&amp;",
  );
}

export function sanitizeResumeHtmlForDocx(html: string) {
  return escapeBareAmpersandsInHtml(stripInvalidXmlCharacters(html));
}

/** Upgrade legacy section headings to resume-section class. */
function normalizeSectionHeadings(html: string) {
  return html.replace(/<h2(?: class="resume-section")?>([^<]*)<\/h2>/g, (_match, title: string) => {
    const normalized = title.trim().toUpperCase();
    const titleMap: Record<string, string> = {
      SUMMARY: RESUME_SECTION_TITLES.summary,
      "CAREER SUMMARY": RESUME_SECTION_TITLES.summary,
      "TECHNICAL SKILLS": RESUME_SECTION_TITLES.skills,
      "KEY COMPETENCIES": RESUME_SECTION_TITLES.skills,
      SKILLS: RESUME_SECTION_TITLES.skills,
      EXPERIENCE: RESUME_SECTION_TITLES.experience,
      "WORK EXPERIENCE": RESUME_SECTION_TITLES.experience,
      EDUCATION: RESUME_SECTION_TITLES.education,
      "EDUCATIONAL BACKGROUND": RESUME_SECTION_TITLES.education,
    };
    const mapped = titleMap[normalized] ?? normalized;
    return `<h2 class="resume-section">${mapped}</h2>`;
  });
}

/** Convert legacy single-line job format to table + bullets where possible. */
function migrateLegacyJobLines(html: string) {
  return html.replace(
    /<p class="resume-job-line"><strong>([^<]+)<\/strong>(?:\s*\|\s*([^<]*))?<\/p>\s*((?:<p class="resume-detail">[\s\S]*?<\/p>\s*)+)/g,
    (_match, boldPart: string, rest: string | undefined, bulletsBlock: string) => {
      const segments = [boldPart, rest?.trim() ?? ""]
        .filter((part) => part.length > 0)
        .flatMap((part) => part.split("|").map((s) => s.trim()))
        .filter(Boolean);

      if (segments.length < 3) return _match;

      const title = segments[0];
      const company = segments[1].toUpperCase();
      const location = segments[2] ?? "";
      const dates = segments[3] ?? "";

      const bulletItems = [...bulletsBlock.matchAll(/<p class="resume-detail">([\s\S]*?)<\/p>/g)]
        .map((m) => `<li>${m[1].trim()}</li>`)
        .join("\n");

      return `<table class="resume-role-table">
  <tr>
    <td class="resume-left"><strong>${company}</strong></td>
    <td class="resume-right"><strong>${location}</strong></td>
  </tr>
  <tr>
    <td class="resume-left"><strong><em>${title}</em></strong></td>
    <td class="resume-right"><strong>${dates}</strong></td>
  </tr>
</table>
<ul class="resume-bullets">
${bulletItems}
</ul>`;
    },
  );
}

/** Convert legacy skills blocks to competency paragraphs. */
function migrateLegacySkills(html: string) {
  const skillsHeading = RESUME_SECTION_TITLES.skills;
  const sectionMatch = html.match(
    new RegExp(
      `<h2 class="resume-section">(?:KEY COMPETENCIES|${skillsHeading})<\\/h2>([\\s\\S]*?)(?=<h2 class="resume-section">|$)`,
    ),
  );
  if (!sectionMatch) return html;

  const body = sectionMatch[1];
  if (body.includes('class="resume-competency"')) return html;

  let items = [...body.matchAll(/<p><strong>([^<]+):<\/strong>\s*([^<]*)<\/p>/g)]
    .map((m) => `<p class="resume-competency"><strong>${m[1]}:</strong>${m[2]}</p>`)
    .join("\n");

  if (!items && body.includes("resume-competencies")) {
    items = [...body.matchAll(/<li><strong>([^<]+):<\/strong>\s*([^<]*)<\/li>/g)]
      .map((m) => `<p class="resume-competency"><strong>${m[1]}:</strong>${m[2]}</p>`)
      .join("\n");
  }

  if (!items) return html;

  const replacement = `<h2 class="resume-section">${skillsHeading}</h2>\n${items}`;
  return html.replace(
    new RegExp(
      `<h2 class="resume-section">(?:KEY COMPETENCIES|${skillsHeading})<\\/h2>[\\s\\S]*?(?=<h2 class="resume-section">|$)`,
    ),
    `${replacement}\n`,
  );
}

/** Convert competency bullet lists to plain paragraphs (matches preview + Word). */
function migrateCompetencyListToParagraphs(html: string) {
  return html.replace(
    /<ul class="resume-competencies">([\s\S]*?)<\/ul>/g,
    (_match, inner: string) => {
      const paragraphs = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)]
        .map((m) => `<p class="resume-competency">${m[1].trim()}</p>`)
        .join("\n");
      return paragraphs || _match;
    },
  );
}

/** Convert stray plain bullets to resume-bullets list. */
function normalizeListItems(html: string) {
  if (html.includes('class="resume-bullets"') || html.includes('class="resume-competencies"')) {
    return html.replace(/<ul>([\s\S]*?)<\/ul>/g, (_match, inner: string) => {
      if (inner.includes("resume-bullets") || inner.includes("resume-competencies")) {
        return _match;
      }
      return `<ul class="resume-bullets">${inner}</ul>`;
    });
  }

  let result = html;
  result = result.replace(/<li>([\s\S]*?)<\/li>/g, (_match, inner: string) => {
    const text = inner.trim();
    if (!text) return "";
    return `<li>${text}</li>`;
  });
  result = result.replace(/<ul>([\s\S]*?)<\/ul>/g, (_match, inner: string) => {
    return `<ul class="resume-bullets">${inner}</ul>`;
  });
  return result;
}

/** Wrap orphan resume-detail paragraphs in a bullet list. */
function wrapOrphanDetails(html: string) {
  return html.replace(
    /(<table class="resume-role-table">[\s\S]*?<\/table>)\s*((?:<p class="resume-detail">[\s\S]*?<\/p>\s*)+)/g,
    (_match, table: string, bulletsBlock: string) => {
      const items = [...bulletsBlock.matchAll(/<p class="resume-detail">([\s\S]*?)<\/p>/g)]
        .map((m) => `<li>${m[1].trim()}</li>`)
        .join("\n");
      return `${table}\n<ul class="resume-bullets">\n${items}\n</ul>`;
    },
  );
}

export function normalizeResumeHtml(html: string) {
  let resumeHtml = html;

  if (resumeHtml.includes("```html")) {
    resumeHtml = resumeHtml.replace(/```html\n?/g, "").replace(/```\n?/g, "");
  }

  resumeHtml = resumeHtml.replace(/^```\w+\n?/, "").replace(/```$/, "").trim();

  if (resumeHtml.includes("<html>") && resumeHtml.includes("</html>")) {
    const bodyMatch = resumeHtml.match(/<body>([\s\S]*)<\/body>/);
    if (bodyMatch) resumeHtml = bodyMatch[1];
  }

  resumeHtml = normalizeSectionHeadings(resumeHtml);
  resumeHtml = migrateLegacyJobLines(resumeHtml);
  resumeHtml = wrapOrphanDetails(resumeHtml);
  resumeHtml = migrateLegacySkills(resumeHtml);
  resumeHtml = migrateCompetencyListToParagraphs(resumeHtml);
  resumeHtml = normalizeListItems(resumeHtml);
  resumeHtml = sanitizeResumeHtmlForDocx(resumeHtml);
  resumeHtml = stripEmDashesFromResumeHtml(resumeHtml);
  resumeHtml = stripWorkModeFromResumeHtml(resumeHtml);

  return resumeHtml.trim();
}

function buildResumeBodyCss(theme: ResumeTheme, bodyMargin: string) {
  const font = theme.font.stack;
  const { text, headingRule, link } = theme.colors;

  return `body { font-family: ${font}; color: ${text}; margin: ${bodyMargin}; }
h1 { font-family: ${font}; font-size: 20pt; font-weight: bold; text-align: center; margin: 0 0 6pt 0; color: ${text}; }
p.resume-contact { font-family: ${font}; font-size: 10pt; text-align: center; margin: 0 0 14pt 0; color: ${text}; }
h2.resume-section { font-family: ${font}; font-size: 11pt; font-weight: bold; text-transform: uppercase; text-align: left; margin: 14pt 0 6pt 0; border-bottom: 1px solid ${headingRule}; padding-bottom: 3pt; color: ${text}; }
p.resume-summary { font-family: ${font}; font-size: 11pt; margin: 0 0 8pt 0; line-height: 1.35; color: ${text}; }
table.resume-role-table { width: 100%; border-collapse: collapse; margin: 10pt 0 4pt 0; border: none; }
table.resume-role-table td { font-family: ${font}; font-size: 11pt; border: none; padding: 0; vertical-align: top; color: ${text}; }
td.resume-left { text-align: left; width: 70%; }
td.resume-right { text-align: right; width: 30%; }
ul.resume-competencies, ul.resume-bullets { font-family: ${font}; font-size: 11pt; margin: 0 0 8pt 0; padding-left: 18pt; line-height: 1.35; color: ${text}; }
p.resume-competency { font-family: ${font}; font-size: 11pt; margin: 0 0 3pt 0; line-height: 1.35; color: ${text}; }
ul.resume-bullets li { margin: 0 0 4pt 0; }
p.resume-edu-note { font-family: ${font}; font-size: 11pt; margin: 0 0 8pt 0; color: ${text}; }
strong { font-weight: bold; }
em { font-style: italic; }
a { color: ${link}; text-decoration: underline; }`;
}

export function wrapResumeDocumentHtml(
  bodyHtml: string,
  options?: { forPdf?: boolean; theme?: ResumeTheme },
) {
  const theme = options?.theme ?? DEFAULT_RESUME_THEME;
  const forPdf = options?.forPdf ?? false;
  const bodyMargin = forPdf ? "0" : RESUME_PAGE_MARGIN;
  const pdfRules = forPdf ? RESUME_PDF_PRINT_CSS : "";
  const fontRules = forPdf ? getEmbeddedResumeFontFaceCss(theme) : "";
  const bodyCss = buildResumeBodyCss(theme, bodyMargin);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
${fontRules}
${pdfRules}${bodyCss}
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}
