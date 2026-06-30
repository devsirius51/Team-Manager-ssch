import type { JobAnalysis } from "@/server/resumes/prompts";

const JD_STACK_EXTRACTORS: Array<{ label: string; pattern: RegExp }> = [
  { label: "Java", pattern: /\bjava(?:\s*\/\s*spring|\s*\(programming language\))?\b/i },
  { label: "Spring Boot", pattern: /\bspring boot\b/i },
  { label: "Spring", pattern: /\bspring\b/i },
  { label: "React", pattern: /\breact(?:\.js)?\b/i },
  { label: "JavaScript", pattern: /\bjavascript\b/i },
  { label: "TypeScript", pattern: /\btypescript\b/i },
  { label: "Python", pattern: /\bpython\b/i },
  { label: "Golang", pattern: /\bgolang\b|\bgo\s+lang\b/i },
  { label: "C#", pattern: /\bc#\b|\.net\b/i },
  { label: "Node.js", pattern: /\bnode\.?js\b/i },
  { label: "Kubernetes", pattern: /\bkubernetes\b|\bk8s\b/i },
];

function uniqueStack(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** Merge model must-haves with explicit stack signals from raw JD text. */
export function enrichMustHaveTechFromJobText(
  analysis: JobAnalysis,
  jobDescription: string,
): string[] {
  const jd = jobDescription.trim();
  const merged = [...(analysis.mustHaveTech ?? [])];

  for (const { label, pattern } of JD_STACK_EXTRACTORS) {
    if (!pattern.test(jd)) continue;
    const already = merged.some((item) => pattern.test(item) || item.toLowerCase() === label.toLowerCase());
    if (!already) merged.push(label);
  }

  return uniqueStack(merged).slice(0, 8);
}

/** Headline stack for recent-role bullets and summary (JD-first, not bench-default). */
export function getPrimaryStack(analysis: JobAnalysis): string[] {
  return uniqueStack(analysis.mustHaveTech ?? []).slice(0, 5);
}

export function buildPrimaryStackGuidance(analysis: JobAnalysis): string {
  const stack = getPrimaryStack(analysis);
  if (stack.length === 0) return "";

  const headline = stack.slice(0, 3).join(", ");
  const substitutes = stack.some((item) => /java|spring/i.test(item))
    ? "Golang, Kubernetes, or gRPC"
    : stack.some((item) => /golang|go\b/i.test(item))
      ? "Java/Spring or unrelated stacks"
      : "unrelated substitute stacks";

  return [
    "PRIMARY TARGET STACK (from job posting — mandatory):",
    `- Required technologies: ${stack.join(", ")}.`,
    `- Summary: include ${headline} among the at-most-2 named technologies.`,
    `- Skills: list ${headline} in Languages & Frameworks (not only adjacent tools).`,
    `- Most recent 1–2 roles: service/API bullets must use ${headline} — do NOT replace with ${substitutes} unless the posting also requires them.`,
    `- Older roles: use period-appropriate stacks (.NET, SQL Server, etc.); migrate toward ${headline} only in recent roles if plausible.`,
  ].join("\n");
}

function stackMentioned(html: string, label: string): boolean {
  const lower = html.toLowerCase();
  const key = label.toLowerCase();

  if (key === "java") return /\bjava\b/.test(lower);
  if (key === "spring boot" || key === "spring") return /\bspring\b/.test(lower);
  if (key === "react") return /\breact\b/.test(lower);
  if (key === "javascript") return /\bjavascript\b/.test(lower);
  if (key === "golang") return /\bgolang\b|\bgo\b/.test(lower);
  if (key === "c#") return /\bc#\b|\.net\b/.test(lower);

  return lower.includes(key);
}

/** Flag when JD must-haves are absent from summary + skills + recent experience. */
export function auditPrimaryStackCoverage(
  html: string,
  analysis: JobAnalysis,
): string[] {
  const stack = getPrimaryStack(analysis);
  if (stack.length === 0) return [];

  const missing: string[] = [];
  for (const tech of stack.slice(0, 4)) {
    if (!stackMentioned(html, tech)) {
      missing.push(tech);
    }
  }

  if (missing.length === 0) return [];

  return [
    `Missing required JD stack in resume (add to summary, skills, and recent-role bullets): ${missing.join(", ")}.`,
  ];
}
