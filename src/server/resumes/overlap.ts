import type { JobAnalysis } from "@/server/resumes/prompts";
import {
  inferRoleFamily,
  roleFamilyLabel,
  type RoleFamily,
} from "@/server/resumes/role-family";

export interface TailoringPlan {
  targetTech: string[];
  emphasizeThemes: string[];
  summaryLead: string;
  bulletGuidance: string;
  skillsGuidance: string;
}

/** JD-first tailoring plan with ~70% relevance — credible, not a keyword mirror of the posting. */
export function buildTailoringPlan(
  analysis: JobAnalysis,
  roleFamily: RoleFamily = inferRoleFamily(analysis),
): TailoringPlan {
  const mustHave = analysis.mustHaveTech ?? [];
  const themes = analysis.themes ?? [];
  const headlineTech = mustHave.slice(0, 3);
  const titleLower = analysis.title.toLowerCase();
  const roleLower = analysis.roleType.toLowerCase();

  const isPlatformRole =
    roleFamily === "engineering" &&
    (titleLower.includes("cloud") ||
      titleLower.includes("platform") ||
      titleLower.includes("infrastructure") ||
      roleLower.includes("cloud") ||
      roleLower.includes("platform") ||
      roleLower.includes("infrastructure"));

  let summaryLead = `Write a 2–3 sentence summary as a "${analysis.title}" (${roleFamilyLabel(roleFamily)}). Plain English only — no cloud-native, high-throughput, fast-moving, or cutting-edge filler. Lead with role and years; at most 2 technologies.`;

  if (analysis.domain.trim() || analysis.domainAdjacency) {
    summaryLead += ` Include one short sentence bridging bench work to ${analysis.domain || "the target industry"} problems (enrollment, regulated workflows, admin portals) without naming the target company.`;
  }

  if (roleFamily === "design") {
    summaryLead = `Write the summary as a "${analysis.title}" / product designer. Lead with design craft, user-centered product work, and years of experience. Mention Figma or prototyping only if natural — do NOT default to Java, C#, or backend engineering language.`;
  } else if (isPlatformRole && headlineTech.length > 0) {
    summaryLead = `Write the summary as a ${analysis.title} / platform engineer. Mention at most 2–3 headline technologies (e.g. ${headlineTech.join(", ")}) in natural prose. Do NOT list every cloud/IaC tool from the posting.`;
  } else if (headlineTech.length > 0) {
    summaryLead = `Write the summary for a "${analysis.title}" candidate. Lead with ${headlineTech.slice(0, 2).join(" and ")} — these are required by the posting. Weave in at most one more headline technology naturally. Do NOT substitute a different primary stack (e.g. Golang/Kubernetes when the JD requires Java/Spring).`;
  }

  const bulletGuidanceParts = [
    "Target ~70% job relevance across the resume: most bullets should fit the target role, but ~30% can reflect authentic employer work that is plausible even if not in the JD.",
    "Use project scenarios as source material; do not force every bullet to mention JD keywords.",
    "Order bullets with the most job-relevant work first within each role.",
    "At most 65% of bullets may include an explicit number, count, or percentage — the rest should describe scope, collaboration, design ownership, or outcomes without metrics.",
    "Vary bullet openings — no single verb may start more than 25% of bullets. Mix Owned, Partnered with, Shipped, Migrated, Improved, Supported.",
    "Use believable metrics when you do quantify: prefer 15–40% improvements, team sizes, record counts, or time saved. No code-coverage percentages above 80%.",
    "Concentrate target-job stack in the 1–2 most recent roles; older roles use period-appropriate technologies.",
  ];

  if (roleFamily === "design") {
    bulletGuidanceParts.push(
      "Reframe each employer's work through a design lens: user flows, prototypes, usability testing, design systems, stakeholder workshops — even when the bench job title says Developer or Engineer.",
    );
  } else if (roleFamily !== "engineering") {
    bulletGuidanceParts.push(
      `Match bullet content to ${roleFamilyLabel(roleFamily)} responsibilities — do not use a software engineering template.`,
    );
  }

  if (analysis.processPractices.length > 0) {
    bulletGuidanceParts.push(
      `Weave JD practices into skills and recent bullets where natural: ${analysis.processPractices.join(", ")}.`,
    );
  }

  if (analysis.domain.trim() || analysis.domainAdjacency) {
    bulletGuidanceParts.push(
      "At least one bullet in the most recent role should describe work adjacent to the target domain (benefits enrollment, policy admin, regulated transactional data, broker-facing tools) mapped onto the real employer's business.",
    );
  }

  if (analysis.requiresAiToolsMention) {
    bulletGuidanceParts.push(
      `Mention ${analysis.aiToolsLabel || "AI-assisted development"} exactly once (summary or one recent bullet).`,
    );
  }

  let skillsGuidance =
    "Use 4–6 skill categories (not a JD checklist). Cover ~70% of must-haves plus plausible supporting skills.";
  if (roleFamily === "design") {
    skillsGuidance =
      "Skills section must read as a designer: UX research, prototyping, design systems, accessibility, visual design, and tools (Figma, Sketch, Adobe CC, HTML/CSS for handoff). Do NOT list backend languages (Java, C#, .NET) unless the JD explicitly requires them.";
  } else if (mustHave.length > 0) {
    skillsGuidance = `Required stack from posting: ${mustHave.join(", ")}. List ${headlineTech.join(", ")} prominently in Languages & Frameworks. Do NOT replace the JD's primary languages with unrelated stacks. Add adjacent tools only where credible.`;
  }

  if (themes.length > 0) {
    bulletGuidanceParts.push(`Emphasize themes where natural: ${themes.join(", ")}.`);
  }

  if (analysis.processPractices.length > 0) {
    skillsGuidance += ` Include process/tools from the posting in dedicated lines: ${analysis.processPractices.join(", ")}.`;
  }

  return {
    targetTech: mustHave,
    emphasizeThemes: themes,
    summaryLead,
    bulletGuidance: bulletGuidanceParts.join(" "),
    skillsGuidance,
  };
}

export function formatTailoringPlanForPrompt(plan: TailoringPlan): string {
  const lines = [
    "TAILORING PLAN (~70% job fit — credible, not a JD clone):",
    `- Summary: ${plan.summaryLead}`,
    `- Skills: ${plan.skillsGuidance}`,
    `- Bullets: ${plan.bulletGuidance}`,
  ];

  if (plan.targetTech.length > 0) {
    lines.push(
      `- Reference skills/tools (use subset naturally, not all at once): ${plan.targetTech.join(", ")}`,
    );
  }
  if (plan.emphasizeThemes.length > 0) {
    lines.push(`- Themes to weave in where natural: ${plan.emphasizeThemes.join(", ")}`);
  }

  return lines.join("\n");
}
