import { callDeepSeek } from "@/server/resumes/deepseek";
import type { JobAnalysis } from "@/server/resumes/prompts";
import { buildTouchpointsGuidance } from "@/server/resumes/jd-touchpoints";
import { normalizeResumeHtml, RESUME_SECTION_TITLES } from "@/server/resumes/format";

export const HUMANIZE_SYSTEM_PROMPT = `You rewrite resume body HTML so it sounds like a real person wrote it — a native English-speaking professional updating their own resume for a specific target role.

You receive a DRAFT resume in HTML. Rewrite the prose only. Return the same HTML structure from docs/resume-format.md.

GOAL — sound human, not AI:
- Plain, direct English. How a candidate updates their own resume in 30–45 minutes — not an ATS optimizer.
- Preserve the TARGET ROLE voice from the draft (designer, PM, engineer, etc.) — do NOT rewrite a design resume into a software engineering resume.
- Vary bullet rhythm and openings — no single verb (Built, Developed, Led, Architected, Implemented) may start more than 25% of bullets.
- Mix short bullets (scope, collaboration) with longer ones; not every line "[Verb] a [stack] [noun] that [metric]."
- At most 65% of experience bullets may contain a number or percentage — rewrite the rest without metrics.
- Keep inline <strong> on technologies and metrics inside bullets and the summary (recruiters skim bold text).
- If the summary lists every technology from a job posting, rewrite it as a natural career overview with at most 2 technologies named.
- Summary: 2–3 short sentences. Remove banned filler: cloud-native, high-throughput, fast-moving, cutting-edge, world-class, results-driven, proven track record.
- If JD touchpoints are provided, keep required mentions (Scrum, Jira, observability, one AI-tools line) while sounding natural.

METRICS — keep credible:
- Cap quantified bullets at 65% of experience lines. Rewrite excess bullets to describe scope, partnership, or outcomes without digits.
- Replace suspicious numbers: 99.9% uptime, 85%+ code coverage, or a percentage on every line.
- Prefer varied proof points: team size, records processed, time saved, cost reduced — not all percentages.
- Mention AI-assisted tools exactly once when the JD expects them; remove duplicate AI mentions.

REMOVE AI TELLS:
- No em dashes (—). Use commas, periods, or "and" instead of " — " between clauses.
- No "scalable, high-availability", "cross-functional teams", "leveraged", "utilized", "spearheaded", "robust"
- Resume must not read like a keyword-stuffed copy of a job description

KEEP UNCHANGED:
- Section order: ${RESUME_SECTION_TITLES.summary} → ${RESUME_SECTION_TITLES.skills} → ${RESUME_SECTION_TITLES.experience} → ${RESUME_SECTION_TITLES.education}
- All HTML structure: <h2 class="resume-section">, <table class="resume-role-table">, <p class="resume-competency">, <ul class="resume-bullets">
- Company names (ALL CAPS), institutions, job titles, locations, dates in tables — exact text
- Degree names in education tables
- No first person. No <h1> or contact block.

Rewrite text in: resume-summary paragraph, resume-competency lines, experience bullet <li> text.
Return ONLY HTML body — no markdown fences.`;

export function buildHumanizeUserContent(
  draftBodyHtml: string,
  analysis?: JobAnalysis,
) {
  const roleLine = analysis?.title?.trim()
    ? `Target role for this resume: ${analysis.title.trim()}. Keep summary and skills aligned with this role.\n\n`
    : "";

  const touchpoints = analysis
    ? `${buildTouchpointsGuidance(analysis)}\n\n`
    : "";

  return `${roleLine}${touchpoints}Rewrite this draft resume body for a natural, human voice. Keep facts and HTML structure.

${draftBodyHtml}`;
}

export async function humanizeResumeBodyHtml(
  draftBodyHtml: string,
  analysis?: JobAnalysis,
): Promise<string> {
  const trimmed = draftBodyHtml.trim();
  if (!trimmed) return trimmed;

  const raw = await callDeepSeek(
    {
      model: "deepseek-chat",
      messages: [
        { role: "system", content: HUMANIZE_SYSTEM_PROMPT },
        { role: "user", content: buildHumanizeUserContent(trimmed, analysis) },
      ],
      max_tokens: 8000,
      temperature: 0.75,
    },
    { timeoutMs: 90_000 },
  );

  return normalizeResumeHtml(raw);
}
