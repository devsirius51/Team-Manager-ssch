import { callDeepSeek } from "@/server/resumes/deepseek";
import type { JobAnalysis } from "@/server/resumes/prompts";
import {
  buildRoleFamilyGuidance,
  inferRoleFamily,
  roleFamilyLabel,
} from "@/server/resumes/role-family";
import { buildTouchpointsGuidance } from "@/server/resumes/jd-touchpoints";
import { buildPrimaryStackGuidance, getPrimaryStack } from "@/server/resumes/primary-stack";
import {
  buildTechEraGuidance,
  formatTechEraSection,
} from "@/server/resumes/tech-era";
import type { ProfileWorkExperience } from "@/types/candidate-profiles";

export interface SynthesizedRoleScenarios {
  roleIndex: number;
  companyContext: string;
  scenarios: string[];
}

export const SCENARIO_SYNTHESIS_SYSTEM_PROMPT = `You create tailored resume project scenarios for a specific job application.

The bench profile provides employer names, dates, and tailored job titles per role. YOU invent plausible project work — driven by:
1. The TARGET JOB posting (title, role family, themes, must-have skills) — primary guide for ~70% of scenarios
2. The TAILORED JOB TITLE on each role — scenarios must match that title (e.g. Full Stack Engineer → web apps, APIs, front-end/back-end; NOT unrelated tools like ChangePoint or PPM unless the JD asks for them)
3. What each employer company actually does (industry, products, scale) — use your knowledge of the company name

CRITICAL — tailored title drives scenario content:
- Each role has a job title already tailored to the target application (Junior → Senior → Lead progression).
- Write scenarios for THAT role's title at that employer — not generic bench labels.
- If the title is "Senior Full Stack Engineer", scenarios are full-stack software delivery at that company.
- Do NOT default to backend-only, ChangePoint, PPM, or unrelated product names unless the TARGET JOB requires them.

CRITICAL — target role over legacy bench labels:
- Historical bench titles are ignored; use the tailored title on each role in the user message.

For each role, write accomplishment scenarios that:
- About 70% should support the target job role family and themes; ~30% should reflect authentic work at that employer even if not in the JD
- Fit the employer's real business (Lenovo → hardware/supply chain/enterprise IT; a bank → financial systems; etc.)
- Use target job skills in most (not all) JD-aligned scenarios — do NOT keyword-stuff every line
- Only ~70% of scenarios should include a metric (%, count, time saved, team size). The rest: scope, ownership, collaboration, or qualitative outcome with no number
- Vary scenario shape — not every line "[verb] [stack] [thing] [metric]". Mix process, partnership, and scope-only facts
- When using metrics, keep them believable: 15–40% improvements, round user/record counts, realistic team sizes
- Sound specific: work type + tools + outcome in one line each
- No em dashes (—); use commas or short separate phrases

TECH ERA (mandatory):
- Each role includes a date range. Use only period-appropriate tools for that era (see user message).
- Put the posting's primary stack (from must-have skills in the user message) mainly in the 1–2 most recent roles — NOT a substitute stack the JD does not ask for.
- Older roles (ended before 2013): .NET, SQL Server, ASP.NET — NOT modern microservices stacks for the full role unless describing a late migration.
- Roles ending 2013–2016: transitional stacks; at most 1–2 modern tools if describing a late migration.

DOMAIN BRIDGING:
- When the target job has a clear industry (insurtech, employee benefits, fintech), include at least one scenario in the most recent role that maps the employer's real business to similar problems (enrollment flows, benefits admin, regulated data, broker portals, compliance) without claiming insurance employment.
- When the JD stresses process tools (Scrum, Jira, Cypress, observability, AI-assisted dev), include them in recent-role scenarios where plausible — not in every scenario.

Rules:
- Do NOT change job titles, companies, or dates — use the tailored title provided per role
- Scenarios must match the tailored job title on each role
- Do NOT write resume bullets — write one-line project facts for the resume writer to expand
- Return exactly bulletCount scenarios per role
- Ignore any prior candidate skills or summary — the TARGET JOB guides direction

Return ONLY valid JSON (no markdown fences):
{
  "roles": [
    {
      "roleIndex": 0,
      "companyContext": "one line: what this company does",
      "scenarios": ["project fact line 1", "project fact line 2"]
    }
  ]
}`;

export function buildScenarioSynthesisUserContent(params: {
  roles: ProfileWorkExperience[];
  roleIndices: number[];
  analysis: JobAnalysis;
}) {
  const { roles, roleIndices, analysis } = params;
  const stackList = getPrimaryStack(analysis);
  const stackExamples =
    stackList.length > 0 ? stackList.slice(0, 3).join(", ") : "target-job technologies";
  const primaryStack = buildPrimaryStackGuidance(analysis);

  const roleBlocks = roleIndices.map((index) => {
    const role = roles[index];
    return [
      `Role index ${index}:`,
      `- Tailored job title (use on resume; scenarios must match): ${role.jobTitle}`,
      `- Company: ${role.company}`,
      `- Dates: ${role.startDate} – ${role.isCurrent ? "Present" : role.endDate ?? "Present"}`,
      `- Bullets needed: ${role.bulletCount}`,
      buildTechEraGuidance(role, index, roles.length, stackList),
    ].join("\n");
  });

  const themes =
    analysis.themes.length > 0 ? analysis.themes.join(", ") : "none identified";
  const mustHave =
    analysis.mustHaveTech.length > 0
      ? analysis.mustHaveTech.join(", ")
      : "none identified";

  const roleFamily = inferRoleFamily(analysis);
  const roleGuidance = buildRoleFamilyGuidance(roleFamily, analysis);
  const touchpoints = buildTouchpointsGuidance(analysis);

  return [
    "TARGET JOB (primary driver for all scenarios):",
    `- Title: ${analysis.title}`,
    `- Role family: ${roleFamilyLabel(roleFamily)}`,
    `- Role type: ${analysis.roleType || "not specified"}`,
    `- Domain: ${analysis.domain || "not specified"}`,
    `- Seniority: ${analysis.seniority || "not specified"}`,
    `- Themes: ${themes}`,
    `- Must-have skills/tools (use in ~70% of scenarios, not every line): ${mustHave}`,
    "",
    roleGuidance,
    "",
    ...(primaryStack ? [primaryStack, ""] : []),
    touchpoints,
    "",
    formatTechEraSection(roles, stackList),
    "",
    `Recent roles must feature ${stackExamples} where era-appropriate — not a different primary backend stack.`,
    "",
    "ROLES TO SYNTHESIZE (tailored titles + seniority arc — scenarios must match each role's title):",
    ...roleBlocks,
    "",
    "Write scenarios so the final resume reads human-written: varied rhythm, credible dates vs stack, target-job tech concentrated in recent roles.",
  ].join("\n");
}

export function parseScenarioSynthesis(raw: string): SynthesizedRoleScenarios[] {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return [];

  const parsed = JSON.parse(jsonMatch[0]) as {
    roles?: Array<{
      roleIndex?: number;
      companyContext?: string;
      scenarios?: unknown[];
    }>;
  };

  if (!Array.isArray(parsed.roles)) return [];

  return parsed.roles
    .map((item) => ({
      roleIndex: Number(item.roleIndex ?? -1),
      companyContext: String(item.companyContext ?? "").trim(),
      scenarios: Array.isArray(item.scenarios)
        ? item.scenarios.map((line) => String(line).trim()).filter(Boolean)
        : [],
    }))
    .filter((item) => item.roleIndex >= 0 && item.scenarios.length > 0);
}

export interface EnrichedExperiences {
  experiences: ProfileWorkExperience[];
  synthesizedRoleIds: Set<string>;
}

export async function enrichExperiencesWithScenarios(
  experiences: ProfileWorkExperience[],
  analysis: JobAnalysis,
): Promise<EnrichedExperiences> {
  const roleIndices = experiences
    .map((exp, index) => ({ exp, index }))
    .filter(
      ({ exp }) =>
        exp.jobTitle.trim() &&
        exp.company.trim() &&
        !exp.bulletHints.trim(),
    )
    .map(({ index }) => index);

  if (roleIndices.length === 0) {
    return { experiences, synthesizedRoleIds: new Set() };
  }

  const raw = await callDeepSeek(
    {
      model: "deepseek-chat",
      messages: [
        { role: "system", content: SCENARIO_SYNTHESIS_SYSTEM_PROMPT },
        {
          role: "user",
          content: buildScenarioSynthesisUserContent({
            roles: experiences,
            roleIndices,
            analysis,
          }),
        },
      ],
      max_tokens: 4000,
      temperature: 0.65,
    },
    { timeoutMs: 60_000 },
  );

  const synthesized = parseScenarioSynthesis(raw);
  if (synthesized.length === 0) {
    return { experiences, synthesizedRoleIds: new Set() };
  }

  const byIndex = new Map(synthesized.map((item) => [item.roleIndex, item]));
  const synthesizedRoleIds = new Set<string>();

  const enriched = experiences.map((exp, index) => {
    const syn = byIndex.get(index);
    if (!syn || exp.bulletHints.trim()) return exp;

    synthesizedRoleIds.add(exp.id);
    const lines = syn.scenarios.slice(0, exp.bulletCount);
    return {
      ...exp,
      bulletHints: lines.join("\n"),
    };
  });

  return { experiences: enriched, synthesizedRoleIds };
}
