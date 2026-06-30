import type { ResumeTheme } from "@/lib/resumes/resume-themes";
import { getEmbeddedResumeFontFaceCss } from "@/server/resumes/resume-fonts";

/** Scoped CSS for in-app preview — mirrors PDF export for the given theme. */
export function buildResumePreviewScopedCss(theme: ResumeTheme): string {
  const fontFace = getEmbeddedResumeFontFaceCss(theme);
  const font = theme.font.stack;
  const { text, headingRule, link } = theme.colors;

  return `${fontFace}

.resume-document-preview {
  background: #fff;
  color: ${text};
  font-family: ${font};
  padding: 1.5rem 1.75rem;
  line-height: 1.35;
}
.resume-document-preview h1 {
  font-size: 1.35rem;
  font-weight: bold;
  text-align: center;
  margin: 0 0 0.35rem 0;
  color: ${text};
}
.resume-document-preview p.resume-contact {
  font-size: 0.72rem;
  text-align: center;
  margin: 0 0 1rem 0;
  color: ${text};
}
.resume-document-preview h2.resume-section {
  font-size: 0.78rem;
  font-weight: bold;
  text-transform: uppercase;
  text-align: left;
  margin: 0.9rem 0 0.35rem 0;
  border-bottom: 1px solid ${headingRule};
  padding-bottom: 0.15rem;
  color: ${text};
}
.resume-document-preview p.resume-summary {
  font-size: 0.78rem;
  margin: 0 0 0.5rem 0;
  color: ${text};
}
.resume-document-preview table.resume-role-table {
  width: 100%;
  border-collapse: collapse;
  margin: 0.6rem 0 0.25rem 0;
}
.resume-document-preview table.resume-role-table td {
  font-size: 0.78rem;
  vertical-align: top;
  padding: 0;
  border: none;
  color: ${text};
}
.resume-document-preview td.resume-left {
  text-align: left;
  width: 70%;
}
.resume-document-preview td.resume-right {
  text-align: right;
  width: 30%;
}
.resume-document-preview p.resume-competency {
  font-size: 0.78rem;
  margin: 0 0 0.2rem 0;
  color: ${text};
}
.resume-document-preview ul.resume-bullets {
  font-size: 0.78rem;
  margin: 0 0 0.5rem 0;
  padding-left: 1.1rem;
  list-style-type: disc;
  color: ${text};
}
.resume-document-preview ul.resume-bullets li {
  margin-bottom: 0.25rem;
}
.resume-document-preview p.resume-edu-note {
  font-size: 0.78rem;
  margin: 0 0 0.5rem 0;
  color: ${text};
}
.resume-document-preview strong {
  font-weight: bold;
}
.resume-document-preview em {
  font-style: italic;
}
.resume-document-preview a {
  color: ${link};
  text-decoration: underline;
}`;
}
