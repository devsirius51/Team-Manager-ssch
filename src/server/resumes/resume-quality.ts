import type { JobAnalysis } from "@/server/resumes/prompts";
import {
  auditJdTouchpoints,
  buildTouchpointsGuidance,
} from "@/server/resumes/jd-touchpoints";
import { buildPrimaryStackGuidance } from "@/server/resumes/primary-stack";
import { auditPrimaryStackCoverage } from "@/server/resumes/primary-stack";
import { callDeepSeek } from "@/server/resumes/deepseek";
import { normalizeResumeHtml, RESUME_SECTION_TITLES } from "@/server/resumes/format";
import {
  detectAnachronisticTech,
  roleYearRange,
} from "@/server/resumes/tech-era";
import type { ProfileWorkExperience } from "@/types/candidate-profiles";

const METRIC_PATTERN =
  /\b\d+(\.\d+)?%|\b\d{1,3}(,\d{3})+\+?|\b\d+\s*(ms|sec|seconds|minutes|hours|days|weeks|months)\b|\bby\s+\d+|\b\d+k\+?\b|\b\d+\+\s+(users|agents|records|orders|calls|transactions|test cases)\b/i;

const BULLET_OPENER_PATTERN = /^\s*(?:<[^>]+>)*\s*([A-Za-z]+)/;

const OVERUSED_OPENERS = new Set([
  "built",
  "developed",
  "led",
  "architected",
  "implemented",
  "automated",
  "integrated",
  "designed",
  "created",
  "established",
]);

const MAX_METRIC_RATIO = 0.65;
const MAX_OPENER_SHARE = 0.28;
const MAX_CODE_COVERAGE = 80;

export interface ResumeQualityReport {
  totalBullets: number;
  bulletsWithMetrics: number;
  metricRatio: number;
  openerCounts: Record<string, number>;
  dominantOpener: string | null;
  anachronismIssues: string[];
  issues: string[];
  passesQualityBar: boolean;
}

function extractExperienceBullets(html: string): string[] {
  const experienceMatch = html.match(
    new RegExp(
      `<h2[^>]*>\\s*${RESUME_SECTION_TITLES.experience}\\s*</h2>([\\s\\S]*?)(?=<h2|$)`,
      "i",
    ),
  );
  if (!experienceMatch) return [];

  const section = experienceMatch[1];
  const bullets: string[] = [];
  const liPattern = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let match: RegExpExecArray | null;
  while ((match = liPattern.exec(section)) !== null) {
    bullets.push(match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  }
  return bullets;
}

function bulletHasMetric(text: string): boolean {
  return METRIC_PATTERN.test(text);
}

function bulletOpener(text: string): string | null {
  const match = text.match(BULLET_OPENER_PATTERN);
  if (!match) return null;
  return match[1].toLowerCase();
}

export function auditResumeBodyHtml(
  html: string,
  experiences?: ProfileWorkExperience[],
  analysis?: JobAnalysis,
): ResumeQualityReport {
  const bullets = extractExperienceBullets(html);
  const bulletsWithMetrics = bullets.filter(bulletHasMetric).length;
  const metricRatio =
    bullets.length === 0 ? 0 : bulletsWithMetrics / bullets.length;

  const openerCounts: Record<string, number> = {};
  for (const bullet of bullets) {
    const opener = bulletOpener(bullet);
    if (opener && OVERUSED_OPENERS.has(opener)) {
      openerCounts[opener] = (openerCounts[opener] ?? 0) + 1;
    }
  }

  let dominantOpener: string | null = null;
  let dominantShare = 0;
  for (const [verb, count] of Object.entries(openerCounts)) {
    const share = bullets.length === 0 ? 0 : count / bullets.length;
    if (share > dominantShare) {
      dominantShare = share;
      dominantOpener = verb;
    }
  }

  const anachronismIssues: string[] = [];
  if (experiences && experiences.length > 0) {
    const bulletsPerRole = experiences.map((exp) => exp.bulletCount);
    let offset = 0;
    for (let i = 0; i < experiences.length; i++) {
      const count = bulletsPerRole[i] ?? 0;
      const roleBullets = bullets.slice(offset, offset + count);
      const { endYear } = roleYearRange(experiences[i]);
      for (const bullet of roleBullets) {
        for (const issue of detectAnachronisticTech(bullet, endYear)) {
          anachronismIssues.push(issue);
        }
      }
      offset += count;
    }
  }

  const issues: string[] = [];
  if (bullets.length > 0 && metricRatio > MAX_METRIC_RATIO) {
    issues.push(
      `Too many quantified bullets (${Math.round(metricRatio * 100)}% — cap at ${Math.round(MAX_METRIC_RATIO * 100)}%). Remove or rewrite metrics on ${bulletsWithMetrics - Math.floor(bullets.length * MAX_METRIC_RATIO)} bullets.`,
    );
  }
  if (dominantOpener && dominantShare > MAX_OPENER_SHARE) {
    issues.push(
      `Too many bullets start with "${dominantOpener}" (${Math.round(dominantShare * 100)}%). Vary openings (Owned, Partnered with, Migrated, Shipped, Improved, Supported, etc.).`,
    );
  }
  if (/\b\d{2,3}%\s+code coverage\b/i.test(html)) {
    issues.push(
      `Code coverage percentages above ${MAX_CODE_COVERAGE}% read as AI filler — remove or replace with qualitative testing outcomes.`,
    );
  }
  if (anachronismIssues.length > 0) {
    issues.push(
      `Anachronistic technologies for role dates: ${[...new Set(anachronismIssues)].slice(0, 5).join("; ")}.`,
    );
  }
  if (/\bAI-assisted\b/i.test(html) && (html.match(/\bAI-assisted\b/gi)?.length ?? 0) > 1) {
    issues.push(
      "Mention AI-assisted tools at most once on the resume.",
    );
  }

  if (analysis) {
    const touchpointAudit = auditJdTouchpoints(html, analysis);
    for (const issue of touchpointAudit.missing) {
      issues.push(issue);
    }
    for (const issue of auditPrimaryStackCoverage(html, analysis)) {
      issues.push(issue);
    }
  }

  const passesQualityBar = issues.length === 0;

  return {
    totalBullets: bullets.length,
    bulletsWithMetrics,
    metricRatio,
    openerCounts,
    dominantOpener,
    anachronismIssues,
    issues,
    passesQualityBar,
  };
}

export const RESUME_QUALITY_POLISH_PROMPT = `You are a senior resume editor. Fix ONLY the quality issues listed — keep HTML structure and all facts (companies, titles, dates, degrees).

RULES:
1. METRICS: At most 65% of experience bullets may contain a number, percentage, or count. Rewrite the rest as scope, collaboration, or outcome without digits.
2. VARIATION: No single verb (Built, Developed, Led, etc.) may start more than 25% of bullets. Mix: Owned, Partnered with, Shipped, Migrated, Improved, Supported, Coordinated, Refactored, Introduced.
3. RHYTHM: Vary sentence length — some short bullets (8–12 words), some longer. Not every bullet: "[Verb] a [stack] [noun] that [metric]."
4. TECH ERA: Replace anachronistic tools with period-appropriate ones for older roles (pre-2013: .NET, SQL Server; not Golang/Kubernetes/React for 2006-era work).
5. JD MIRRORING: Skills section should not read like a copy-paste of a job posting — keep 4–6 categories, omit redundant tools.
6. SUMMARY: 2–3 plain sentences. Remove cloud-native, high-throughput, fast-moving, cutting-edge, and similar filler.
7. JD TOUCHPOINTS: If listed in the user message, add missing practices (Scrum, Jira, Cypress, observability), one domain-adjacent line, and exactly one AI-tools mention when required — naturally, not as a keyword dump.
8. PRIMARY STACK: If the user message lists required JD technologies (e.g. Java, Spring Boot, React), ensure they appear in summary, skills, and recent-role bullets — replace substitute stacks (Golang/Kubernetes) when the JD does not ask for them.
9. AI TELLS: Remove duplicate "AI-assisted" mentions; drop suspicious code-coverage percentages.
9. Keep <strong> on key tech and remaining metrics. No first person. No em dashes.

Return ONLY the corrected HTML body.`;

export function buildQualityPolishUserContent(
  html: string,
  report: ResumeQualityReport,
  analysis?: JobAnalysis,
): string {
  const touchpointBlock = analysis
    ? `\n\n${buildTouchpointsGuidance(analysis)}\n\n${buildPrimaryStackGuidance(analysis)}`
    : "";

  return `Quality issues to fix:
${report.issues.map((issue) => `- ${issue}`).join("\n")}${touchpointBlock}

Current draft:
${html}`;
}

export async function polishResumeQuality(
  bodyHtml: string,
  report: ResumeQualityReport,
  analysis?: JobAnalysis,
): Promise<string> {
  if (report.passesQualityBar) return bodyHtml;

  const raw = await callDeepSeek(
    {
      model: "deepseek-chat",
      messages: [
        { role: "system", content: RESUME_QUALITY_POLISH_PROMPT },
        {
          role: "user",
          content: buildQualityPolishUserContent(bodyHtml, report, analysis),
        },
      ],
      max_tokens: 8000,
      temperature: 0.45,
    },
    { timeoutMs: 90_000 },
  );

  return normalizeResumeHtml(raw);
}

export async function ensureResumeQuality(
  bodyHtml: string,
  experiences: ProfileWorkExperience[],
  analysis?: JobAnalysis,
): Promise<string> {
  let html = bodyHtml;
  for (let attempt = 0; attempt < 2; attempt++) {
    const report = auditResumeBodyHtml(html, experiences, analysis);
    if (report.passesQualityBar) return html;
    html = await polishResumeQuality(html, report, analysis);
  }
  return html;
}
