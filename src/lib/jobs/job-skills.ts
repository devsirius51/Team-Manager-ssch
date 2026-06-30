/** Common skills for job pool tagging (merged with org bench profile skills). */
export const COMMON_JOB_SKILLS = [
  ".NET",
  "AWS",
  "C#",
  "DevOps",
  "Go",
  "Java",
  "JavaScript",
  "Node.js",
  "PHP",
  "Python",
  "React",
  "Ruby",
  "TypeScript",
  "Vue",
] as const;

export function mergeJobSkillOptions(
  organizationSkills: string[],
): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const skill of [...organizationSkills, ...COMMON_JOB_SKILLS]) {
    const trimmed = skill.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(trimmed);
  }

  return merged.sort((a, b) => a.localeCompare(b));
}
