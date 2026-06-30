import type { JobAnalysis } from "@/server/resumes/prompts";

export type RoleFamily =
  | "engineering"
  | "design"
  | "product"
  | "data"
  | "marketing"
  | "operations"
  | "other";

const DESIGN_SIGNALS =
  /\b(designer|design|ux|ui|user experience|user interface|figma|sketch|prototyp|wireframe|design system|visual design|product design|interaction design|ia\b|information architect)/i;

const ENGINEERING_SIGNALS =
  /\b(engineer|developer|software|backend|frontend|full[- ]?stack|devops|sre|platform engineer|architect|programmer|\.net|c#|java\b|python|golang|react\b|node\.js)/i;

const PRODUCT_SIGNALS =
  /\b(product manager|product owner|pm\b|roadmap|stakeholder|prioritiz)/i;

const DATA_SIGNALS =
  /\b(data scientist|data engineer|machine learning|ml engineer|analytics engineer|bi analyst)/i;

const MARKETING_SIGNALS =
  /\b(marketing|growth|seo\b|content strategist|brand|demand gen)/i;

const OPERATIONS_SIGNALS =
  /\b(operations|project manager|program manager|scrum master|agile coach)/i;

function scoreSignals(text: string, pattern: RegExp): number {
  return pattern.test(text) ? 1 : 0;
}

/** Infer role family from JD analysis when the model omits or mislabels roleFamily. */
export function inferRoleFamily(analysis: JobAnalysis): RoleFamily {
  const declared = analysis.roleFamily?.trim().toLowerCase();
  if (declared === "design") return "design";
  if (declared === "engineering") return "engineering";
  if (declared === "product") return "product";
  if (declared === "data") return "data";
  if (declared === "marketing") return "marketing";
  if (declared === "operations") return "operations";
  if (declared === "other") return "other";

  const blob = [
    analysis.title,
    analysis.roleType,
    analysis.domain,
    ...analysis.themes,
    ...analysis.mustHaveTech,
  ]
    .join(" ")
    .toLowerCase();

  const scores: Record<RoleFamily, number> = {
    design: scoreSignals(blob, DESIGN_SIGNALS),
    engineering: scoreSignals(blob, ENGINEERING_SIGNALS),
    product: scoreSignals(blob, PRODUCT_SIGNALS),
    data: scoreSignals(blob, DATA_SIGNALS),
    marketing: scoreSignals(blob, MARKETING_SIGNALS),
    operations: scoreSignals(blob, OPERATIONS_SIGNALS),
    other: 0,
  };

  const ranked = (Object.entries(scores) as [RoleFamily, number][])
    .filter(([family]) => family !== "other")
    .sort((a, b) => b[1] - a[1]);

  if (ranked[0][1] === 0) return "other";
  if (ranked[0][1] === ranked[1]?.[1]) {
    // Tie-break: design beats engineering when title says designer
    if (DESIGN_SIGNALS.test(analysis.title)) return "design";
    if (ENGINEERING_SIGNALS.test(analysis.title)) return "engineering";
  }
  return ranked[0][0];
}

export function roleFamilyLabel(family: RoleFamily): string {
  switch (family) {
    case "design":
      return "product / UX design";
    case "engineering":
      return "software engineering";
    case "product":
      return "product management";
    case "data":
      return "data / analytics";
    case "marketing":
      return "marketing / growth";
    case "operations":
      return "operations / program delivery";
    default:
      return "general professional";
  }
}

export function buildRoleFamilyGuidance(
  family: RoleFamily,
  analysis: JobAnalysis,
): string {
  const targetTitle = analysis.title || "the target role";

  switch (family) {
    case "design":
      return [
        `ROLE FRAMING (${roleFamilyLabel(family)}):`,
        `- Position the candidate for "${targetTitle}" — summary, skills, and bullets must read as a designer, not a software engineer.`,
        `- Skills: emphasize UX/UI, prototyping, user research, design systems, accessibility, and tools like Figma, Sketch, Adobe CC, HTML/CSS for handoff — not backend languages unless the JD asks.`,
        `- Experience bullets: user journeys, wireframes, prototypes, usability testing, design critiques, cross-functional design partnership, AI-assisted design workflows when relevant.`,
        `- Bench job titles may say Developer or Engineer — reframe work as design ownership, product UX, or design-engineering collaboration; do NOT write a backend/API-heavy resume.`,
      ].join("\n");
    case "product":
      return [
        `ROLE FRAMING (${roleFamilyLabel(family)}):`,
        `- Position for "${targetTitle}" — product discovery, roadmaps, requirements, metrics, and stakeholder alignment.`,
        `- Do not default to an engineering skills stack unless the JD is technical PM.`,
      ].join("\n");
    case "data":
      return [
        `ROLE FRAMING (${roleFamilyLabel(family)}):`,
        `- Position for "${targetTitle}" — pipelines, modeling, experimentation, dashboards, and ML where relevant.`,
      ].join("\n");
    case "marketing":
      return [
        `ROLE FRAMING (${roleFamilyLabel(family)}):`,
        `- Position for "${targetTitle}" — campaigns, content, funnel metrics, and channel ownership.`,
      ].join("\n");
    case "operations":
      return [
        `ROLE FRAMING (${roleFamilyLabel(family)}):`,
        `- Position for "${targetTitle}" — delivery, process, cross-team coordination, and outcomes.`,
      ].join("\n");
    case "engineering":
      return [
        `ROLE FRAMING (${roleFamilyLabel(family)}):`,
        `- Position for "${targetTitle}" — implementation, architecture, reliability, and shipping product.`,
      ].join("\n");
    default:
      return [
        `ROLE FRAMING: Match summary, skills, and bullets to "${targetTitle}" and the posting's responsibilities — do not default to a software engineer template.`,
      ].join("\n");
  }
}
