import type { JobAnalysis } from "@/server/resumes/prompts";

/** Corporate / AI filler that makes summaries sound generated. */
export const BANNED_SUMMARY_PHRASES = [
  "cloud-native",
  "high-throughput",
  "fast-moving",
  "fast paced",
  "cutting-edge",
  "world-class",
  "results-driven",
  "proven track record",
  "dynamic environment",
  "synerg",
  "leverag",
  "robust and scalable",
  "passionate about",
  "real problems in fast-moving",
];

const PRACTICE_EXTRACTORS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bscrum\b/i, label: "Scrum" },
  { pattern: /\bagile\b/i, label: "Agile" },
  { pattern: /\bcypress\b/i, label: "Cypress" },
  { pattern: /\brestsharp\b/i, label: "RestSharp" },
  { pattern: /\bjira\b/i, label: "Jira" },
  { pattern: /\bconfluence\b/i, label: "Confluence" },
  { pattern: /\bobservability\b/i, label: "observability" },
  { pattern: /\bcode review/i, label: "code review" },
  { pattern: /\be2e\b|end[- ]to[- ]end test/i, label: "E2E testing" },
  { pattern: /\bci\/cd\b/i, label: "CI/CD" },
  { pattern: /\bmentor/i, label: "mentoring" },
];

const AI_TOOL_PATTERN =
  /\b(ai[- ]assisted|claude code|copilot|github copilot|cursor\b|genai|generative ai)\b/i;

function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

function extractPracticesFromText(text: string): string[] {
  const found: string[] = [];
  for (const { pattern, label } of PRACTICE_EXTRACTORS) {
    if (pattern.test(text)) found.push(label);
  }
  return found;
}

function inferAiToolsLabel(jobDescription: string): string {
  if (/claude code/i.test(jobDescription)) return "Claude Code";
  if (/github copilot|copilot/i.test(jobDescription)) return "GitHub Copilot";
  if (/cursor/i.test(jobDescription)) return "Cursor";
  return "AI-assisted development";
}

function inferDomainAdjacencyFallback(
  domain: string,
  roleType: string,
  company: string,
): string {
  const blob = `${domain} ${roleType} ${company}`.toLowerCase();
  if (/insur|benefits|enrollment|policy|broker|claims/.test(blob)) {
    return "Map bench work to regulated, high-stakes workflows: enrollment, benefits administration, policy data, broker portals, audit trails, and accuracy under compliance pressure — without claiming prior insurance employment.";
  }
  if (/fintech|bank|payment|lending/.test(blob)) {
    return "Map bench work to financial accuracy, transaction integrity, and regulated data handling.";
  }
  if (/health|clinical|hipaa|patient/.test(blob)) {
    return "Map bench work to privacy-sensitive data, workflow accuracy, and user trust in regulated health contexts.";
  }
  if (/saas|b2b|enterprise/.test(blob)) {
    return "Map bench work to multi-tenant B2B products, admin workflows, and stakeholder-facing tooling.";
  }
  return "";
}

export function enrichTouchpointsFromJobText(
  analysis: JobAnalysis,
  jobDescription: string,
): JobAnalysis {
  const jd = jobDescription.trim();
  const fromJd = extractPracticesFromText(jd);
  const mergedPractices = uniqueStrings([
    ...analysis.processPractices,
    ...fromJd,
  ]).slice(0, 8);

  const requiresAi =
    analysis.requiresAiToolsMention || AI_TOOL_PATTERN.test(jd);

  let aiLabel = analysis.aiToolsLabel.trim();
  if (requiresAi && !aiLabel) {
    aiLabel = inferAiToolsLabel(jd);
  }

  let domainAdjacency = analysis.domainAdjacency.trim();
  if (!domainAdjacency && analysis.domain.trim()) {
    domainAdjacency = inferDomainAdjacencyFallback(
      analysis.domain,
      analysis.roleType,
      analysis.company,
    );
  }
  if (!domainAdjacency && jd.length > 0) {
    domainAdjacency = inferDomainAdjacencyFallback(jd, analysis.roleType, analysis.company);
  }

  return {
    ...analysis,
    processPractices: mergedPractices,
    requiresAiToolsMention: requiresAi,
    aiToolsLabel: aiLabel,
    domainAdjacency,
  };
}

export function findBannedSummaryPhrases(summaryText: string): string[] {
  const lower = summaryText.toLowerCase();
  return BANNED_SUMMARY_PHRASES.filter((phrase) => lower.includes(phrase));
}

export function buildTouchpointsGuidance(analysis: JobAnalysis): string {
  const lines = [
    "JD TOUCHPOINTS (weave in naturally — not a keyword dump):",
  ];

  lines.push(
    "- Summary: 2–3 short sentences in plain English. State role, years, and what you actually build. No corporate filler (cloud-native, high-throughput, fast-moving, cutting-edge).",
  );

  if (analysis.domain.trim() || analysis.domainAdjacency) {
    lines.push(
      `- Domain: target context is "${analysis.domain || analysis.roleType}". Include ONE sentence in the summary or ONE recent-role bullet that bridges bench employers to this domain (enrollment, benefits, regulated workflows, etc.) without naming the target company or claiming insurance/fintech employment you do not have.`,
    );
    if (analysis.domainAdjacency) {
      lines.push(`  ${analysis.domainAdjacency}`);
    }
  }

  if (analysis.processPractices.length > 0) {
    lines.push(
      `- Process & tools from posting — include across skills + bullets (not all in one place): ${analysis.processPractices.join(", ")}.`,
    );
    lines.push(
      "  Put Scrum/Agile, Jira/Confluence in a Practices or Collaboration skills line. Put Cypress/RestSharp with Testing. Put observability with monitoring/logging (Prometheus, Grafana, Cloud Logging) in one recent bullet.",
    );
  }

  if (analysis.requiresAiToolsMention) {
    const label = analysis.aiToolsLabel || "AI-assisted development";
    lines.push(
      `- AI tools: the JD expects this. Mention ${label} exactly ONCE (summary or one recent-role bullet) in a matter-of-fact way — not hype.`,
    );
  } else {
    lines.push(
      "- AI tools: mention at most once only if plausible for a recent role.",
    );
  }

  return lines.join("\n");
}

export interface TouchpointAudit {
  missing: string[];
}

export function auditJdTouchpoints(
  html: string,
  analysis: JobAnalysis,
): TouchpointAudit {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const lower = text.toLowerCase();
  const missing: string[] = [];

  const summaryMatch = html.match(
    /<p[^>]*class="resume-summary"[^>]*>([\s\S]*?)<\/p>/i,
  );
  if (summaryMatch) {
    const summaryPlain = summaryMatch[1].replace(/<[^>]+>/g, " ");
    const banned = findBannedSummaryPhrases(summaryPlain);
    for (const phrase of banned) {
      missing.push(`Summary contains banned filler phrase: "${phrase}"`);
    }
  }

  if (analysis.domain.trim() || analysis.domainAdjacency) {
    const domainSignals =
      /benefit|enroll|insur|policy|broker|regulated|compliance|claims|member portal|admin portal/i;
    if (!domainSignals.test(text) && analysis.domain.length > 3) {
      missing.push(
        `Add one domain-adjacent line for "${analysis.domain}" (e.g. enrollment, benefits admin, regulated workflows) in summary or a recent role.`,
      );
    }
  }

  for (const practice of analysis.processPractices) {
    const key = practice.toLowerCase();
    if (key === "e2e testing") {
      if (!/cypress|restsharp|e2e|end.to.end/i.test(lower)) {
        missing.push("Missing E2E testing touchpoint (Cypress, RestSharp, or E2E testing).");
      }
      continue;
    }
    if (key === "code review") {
      if (!/code review/i.test(lower)) missing.push("Missing code review mention.");
      continue;
    }
    if (!lower.includes(key)) {
      missing.push(`Missing JD practice/tool: ${practice}.`);
    }
  }

  if (analysis.requiresAiToolsMention) {
    const aiMention =
      /\bai[- ]assisted\b|claude code|copilot|cursor\b|generative ai/i.test(lower);
    if (!aiMention) {
      missing.push(
        `JD expects AI-assisted dev — add one mention of ${analysis.aiToolsLabel || "AI-assisted development"}.`,
      );
    }
  }

  return { missing: uniqueStrings(missing) };
}

export function formatTouchpointIssuesForPolish(missing: string[]): string {
  if (missing.length === 0) return "";
  return [
    "JD TOUCHPOINT FIXES (required):",
    ...missing.map((item) => `- ${item}`),
  ].join("\n");
}
