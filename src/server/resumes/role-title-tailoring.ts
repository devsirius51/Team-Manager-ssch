import type { JobAnalysis } from "@/server/resumes/prompts";
import type { ProfileWorkExperience } from "@/types/candidate-profiles";

/** Career ladder — oldest roles start low; most recent approaches the target JD seniority. */
const SENIORITY_LADDER = [
  { label: "Intern", level: 0 },
  { label: "Junior", level: 1 },
  { label: "", level: 2 },
  { label: "Senior", level: 3 },
  { label: "Staff", level: 4 },
  { label: "Lead", level: 5 },
  { label: "Principal", level: 6 },
] as const;

const PREFIX_LEVELS: { pattern: RegExp; level: number }[] = [
  { pattern: /^principal\s+/i, level: 6 },
  { pattern: /^lead\s+/i, level: 5 },
  { pattern: /^staff\s+/i, level: 4 },
  { pattern: /^senior\s+/i, level: 3 },
  { pattern: /^sr\.?\s+/i, level: 3 },
  { pattern: /^junior\s+/i, level: 1 },
  { pattern: /^jr\.?\s+/i, level: 1 },
  { pattern: /^intern\s+/i, level: 0 },
];

export interface ParsedTargetTitle {
  coreRole: string;
  targetLevel: number;
  /** e.g. ["Lead", "Senior"] when JD says "Lead Senior Full Stack Engineer" */
  topModifiers: string[];
}

export function parseTargetJobTitle(title: string, seniorityHint?: string): ParsedTargetTitle {
  let remaining = title.trim();
  let targetLevel = 2;
  const topModifiers: string[] = [];

  while (remaining) {
    let stripped = false;
    for (const { pattern, level } of PREFIX_LEVELS) {
      const match = remaining.match(pattern);
      if (match) {
        const word = match[0].trim().replace(/\.$/, "");
        const label =
          word.toLowerCase() === "sr"
            ? "Senior"
            : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        if (label && label !== "Sr") topModifiers.push(label);
        targetLevel = Math.max(targetLevel, level);
        remaining = remaining.replace(pattern, "").trim();
        stripped = true;
        break;
      }
    }
    if (!stripped) break;
  }

  const coreRole = remaining || title.trim();

  const hint = seniorityHint?.toLowerCase() ?? "";
  if (hint.includes("principal")) targetLevel = Math.max(targetLevel, 6);
  else if (hint.includes("staff")) targetLevel = Math.max(targetLevel, 4);
  else if (hint.includes("lead")) targetLevel = Math.max(targetLevel, 5);
  else if (hint.includes("senior") || hint.includes("sr ")) {
    targetLevel = Math.max(targetLevel, 3);
  } else if (hint.includes("junior") || hint.includes("entry")) {
    targetLevel = Math.max(targetLevel, 1);
  } else if (hint.includes("intern")) {
    targetLevel = Math.max(targetLevel, 0);
  }

  return { coreRole, targetLevel, topModifiers };
}

function labelForLevel(level: number): string {
  const entry = SENIORITY_LADDER.find((item) => item.level === level);
  return entry?.label ?? "";
}

function seniorityLevelForRoleIndex(
  roleIndex: number,
  totalRoles: number,
  targetLevel: number,
): number {
  if (totalRoles <= 1) {
    return targetLevel;
  }

  const minLevel = targetLevel >= 4 ? 1 : targetLevel >= 2 ? 0 : 0;
  const progress = roleIndex / (totalRoles - 1);
  const raw = targetLevel * (1 - progress) + minLevel * progress;
  return Math.max(0, Math.min(targetLevel, Math.round(raw)));
}

function buildRoleTitle(
  coreRole: string,
  level: number,
  options: { isMostRecent: boolean; topModifiers: string[] },
): string {
  if (options.isMostRecent && options.topModifiers.length >= 2) {
    const mods = options.topModifiers.slice(0, 2).join(" ");
    return `${mods} ${coreRole}`.replace(/\s+/g, " ").trim();
  }

  const prefix = labelForLevel(level);
  if (!prefix) return coreRole;
  return `${prefix} ${coreRole}`.replace(/\s+/g, " ").trim();
}

/** Rewrite job titles to match the target JD role with a believable seniority arc (index 0 = most recent). */
export function tailorExperienceJobTitles(
  experiences: ProfileWorkExperience[],
  analysis: JobAnalysis,
): ProfileWorkExperience[] {
  if (experiences.length === 0) return experiences;

  const parsed = parseTargetJobTitle(analysis.title, analysis.seniority);
  const total = experiences.length;

  return experiences.map((exp, index) => {
    const level = seniorityLevelForRoleIndex(index, total, parsed.targetLevel);
    const tailoredTitle =
      index === 0 &&
      analysis.title.trim() &&
      analysis.title !== "Not specified"
        ? analysis.title.trim()
        : buildRoleTitle(parsed.coreRole, level, {
            isMostRecent: index === 0,
            topModifiers: parsed.topModifiers,
          });

    return {
      ...exp,
      jobTitle: tailoredTitle,
    };
  });
}
