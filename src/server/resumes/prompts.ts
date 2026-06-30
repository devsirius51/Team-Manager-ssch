/**
 * Resume generation prompts — aligned with docs/resume-format.md
 */

import {
  buildTailoringPlan,
  formatTailoringPlanForPrompt,
} from "@/server/resumes/overlap";
import { RESUME_SECTION_TITLES } from "@/server/resumes/format";
import {
  buildRoleFamilyGuidance,
  inferRoleFamily,
  roleFamilyLabel,
} from "@/server/resumes/role-family";
import { buildTouchpointsGuidance } from "@/server/resumes/jd-touchpoints";
import { buildPrimaryStackGuidance } from "@/server/resumes/primary-stack";

export type JobRoleFamily =
  | "engineering"
  | "design"
  | "product"
  | "data"
  | "marketing"
  | "operations"
  | "other";

export interface JobAnalysis {
  company: string;
  title: string;
  roleType: string;
  roleFamily: JobRoleFamily;
  themes: string[];
  mustHaveTech: string[];
  domain: string;
  seniority: string;
  /** Scrum, Cypress, Jira, observability, code review, etc. */
  processPractices: string[];
  /** How to bridge bench employers to the target industry without fabricating employment. */
  domainAdjacency: string;
  requiresAiToolsMention: boolean;
  aiToolsLabel: string;
}

export const JOB_ANALYSIS_SYSTEM_PROMPT = `You analyze job postings for resume writing context only. You do NOT write resume text.

Return ONLY valid JSON (no markdown fences) with this shape:
{
  "company": "company name or Unknown",
  "title": "job title",
  "roleType": "one line: what kind of work this is",
  "roleFamily": "engineering | design | product | data | marketing | operations | other",
  "themes": ["at most 5 recurring themes — not every keyword"],
  "mustHaveTech": ["at most 8 must-have skills/tools from the posting"],
  "domain": "industry or product context (e.g. Insurtech, employee benefits)",
  "seniority": "IC vs lead, years/scope if implied",
  "processPractices": ["at most 6 practices/tools stressed in posting: Scrum, Cypress, Jira, observability, code review, CI/CD, etc."],
  "domainAdjacency": "one line: how bench work could bridge to this domain WITHOUT claiming industry employment",
  "requiresAiToolsMention": true,
  "aiToolsLabel": "label from posting e.g. Claude Code, or empty string"
}

Rules:
- roleFamily MUST match the job (e.g. Product Designer → design, not engineering)
- domain must capture industry (insurtech, fintech, healthcare) when stated
- processPractices: extract recurring process/tools (Scrum, Jira, Cypress, observability, E2E testing) — not every keyword
- domainAdjacency: e.g. for employee benefits insurtech → enrollment workflows, policy data, broker portals, regulated accuracy
- requiresAiToolsMention: true if posting expects AI-assisted development (Claude Code, Copilot, etc.)
- Prefer themes over keyword laundry lists in "themes"
- mustHaveTech includes design tools (Figma, Sketch), PM skills, or engineering stack as appropriate — not only programming languages
- For design roles, themes should cover UX, research, prototyping, design systems, AI-assisted design — not backend APIs
- Do not list more than 5 themes or 8 mustHaveTech items
- If company is not stated, use "Unknown"`;

export function buildJobAnalysisUserContent(jobDescription: string) {
  return `Analyze this job posting:\n\n${jobDescription}`;
}

export const RESUME_SYSTEM_PROMPT = `You write resume BODY HTML only (no <h1>, no contact line).
Follow docs/resume-format.md exactly.

MODE: JD-FIRST TAILORING (~70% FIT)
- TARGET JOB title and role family guide Summary, Skills, and accomplishment bullets — but the resume must NOT read like a copy of the posting.
- Write for the TARGET ROLE (e.g. Product Designer), NOT the candidate's historical bench job titles. A bench title "Senior Developer" does NOT mean the summary or bullets should be backend engineering when the target job is design.
- Aim for ~70% job relevance and ~30% authentic breadth (employer-specific work, adjacent tools, qualitative outcomes).
- Bench profile provides immutable employers, dates, locations, and education.
- Job titles on each role are pre-tailored to the TARGET JOB with a seniority arc (junior → senior → lead) — use those titles exactly; bullets must match the tailored title and role family.
- Manual project hints under a role override auto-generated scenarios for that role only.

SECTION ORDER (use exact ALL CAPS titles):
1. ${RESUME_SECTION_TITLES.summary}
2. ${RESUME_SECTION_TITLES.skills}
3. ${RESUME_SECTION_TITLES.experience}
4. ${RESUME_SECTION_TITLES.education}

SUMMARY:
- One <p class="resume-summary"> paragraph: **2–3 short sentences**, plain and direct — like a engineer wrote it, not marketing copy
- Lead with target role and years of experience (from dates); at most **2** headline technologies
- If the JD has a clear industry (insurtech, benefits, fintech), include **one plain sentence** bridging your work to similar problems (enrollment, regulated data, admin workflows) — do NOT name the target employer or claim industry employment you lack
- BANNED filler: cloud-native, high-throughput, fast-moving, cutting-edge, world-class, results-driven, proven track record, passionate, dynamic environment
- No first person; no em dashes (—)

SKILLS:
- One <p class="resume-competency"> per category (no bullet list)
- Format: <p class="resume-competency"><strong>Category:</strong> skill1, skill2, skill3</p>
- 4–6 categories (not 8–10) — recruiters spot JD copy-paste when every posting keyword appears
- Include a **Practices & Collaboration** or **Testing** line with JD process tools (Scrum, Jira, Cypress, observability) when the posting stresses them — woven naturally, not a second JD list
- Cover ~70% of JD must-haves plus plausible supporting tools; omit tools that only appear in one old role
- Do NOT mirror the JD "Required Skills" list line-for-line

EXPERIENCE — each role:
<table class="resume-role-table">
  <tr>
    <td class="resume-left"><strong>COMPANY IN ALL CAPS</strong></td>
    <td class="resume-right"><strong>Location</strong></td>
  </tr>
  <tr>
    <td class="resume-left"><strong><em>Job Title</em></strong></td>
    <td class="resume-right"><strong>MM/YYYY – MM/YYYY</strong></td>
  </tr>
</table>
<ul class="resume-bullets">
  <li>Accomplishment with <strong>technologies</strong> and <strong>metrics</strong> bolded for skimming</li>
</ul>
- Use exact company, tailored job title, location, dates from bench profile
- Company name in ALL CAPS on the resume
- Location: city/state or country only — do NOT include work mode (Remote, Hybrid, On-site)
- Write exactly the requested number of bullets per role from project scenarios
- Order bullets: most job-relevant first

EDUCATION — each entry:
<table class="resume-role-table">
  <tr>
    <td class="resume-left"><strong>INSTITUTION IN ALL CAPS</strong></td>
    <td class="resume-right"><strong>YYYY – YYYY</strong></td>
  </tr>
  <tr>
    <td class="resume-left" colspan="2"><strong><em>Degree name</em></strong></td>
  </tr>
</table>
- Optional <p class="resume-edu-note"> for GPA/honors if in bench profile transcript

BULLET STYLE:
- Build from project scenarios; vary opening verbs and sentence length
- No single verb (Built, Developed, Led, Architected, Implemented) may start more than 25% of bullets
- Mix patterns: short scope lines, collaboration without metrics, migration stories, ownership statements
- Bold key tech and metrics inside bullets with <strong> when present
- Plain professional English; no buzzword stuffing
- No em dashes (—). Use commas, short sentences, or "and" to connect ideas
- At most 65% of bullets across the resume may include a number, percentage, or count; the rest describe scope, collaboration, design, or outcomes without metrics
- Use believable metrics when you quantify: 15–40% improvements, user/record counts, time saved. Never put a metric in every bullet. No 85%+ code coverage claims
- ~70% of bullets should align with the target job; ~30% can reflect authentic employer work even if not in the JD

TECH ERA (credibility):
- Match technologies to each role's dates (see bench profile TECH ERA notes)
- Target-job stack belongs mainly in the 1–2 most recent roles
- Roles ending before 2013: .NET, SQL Server, ASP.NET — not Kubernetes, Golang, gRPC, or React for the whole role
- Mention AI-assisted development tools **exactly once** on the entire resume when the JD expects them (summary or one recent bullet) — matter-of-fact, not hype

DO NOT:
- Use pipe-separated single-line job headers (Title | Company | Location | Dates)
- Use plain <p> for bullets — use <ul class="resume-bullets">
- Use Arial styling or web-only layout
- Invent employers or change dates
- Use first person (I/my)

Return ONLY HTML body. Section headings: <h2 class="resume-section">TITLE IN ALL CAPS</h2>`;

export function buildResumeUserContent(
  fullName: string,
  background: string,
  analysis: JobAnalysis,
) {
  const themes =
    analysis.themes.length > 0 ? analysis.themes.join(", ") : "none identified";
  const mustHave =
    analysis.mustHaveTech.length > 0
      ? analysis.mustHaveTech.join(", ")
      : "none identified";
  const roleFamily = inferRoleFamily(analysis);
  const tailoring = formatTailoringPlanForPrompt(
    buildTailoringPlan(analysis, roleFamily),
  );
  const roleGuidance = buildRoleFamilyGuidance(roleFamily, analysis);
  const touchpoints = buildTouchpointsGuidance(analysis);
  const primaryStack = buildPrimaryStackGuidance(analysis);

  return `Candidate: ${fullName}

BENCH PROFILE (immutable employers, dates, locations, education; job titles tailored to this application):
${background}

TARGET JOB (drives Summary, Skills, and accomplishment bullets):
- Title: ${analysis.title}
- Role family: ${roleFamilyLabel(roleFamily)}
- Role type: ${analysis.roleType || "not specified"}
- Domain: ${analysis.domain || "not specified"}
- Seniority: ${analysis.seniority || "not specified"}
- Themes: ${themes}
- Must-have skills/tools: ${mustHave}

${roleGuidance}

${primaryStack ? `${primaryStack}\n\n` : ""}${touchpoints}

${tailoring}

Write a complete resume body in HTML tailored to the TARGET JOB (~70% fit — credible, not a JD clone).
Use bench profile employers and dates exactly. Use the tailored job title on each role exactly. Summary and skills must match the target role family.
Each role's bullets must describe work that fits that role's tailored title (e.g. Full Stack Engineer → web/API/full-stack delivery, not unrelated products).
The resume must read human-written: varied bullet rhythm, capped metrics, period-appropriate tech per role dates.`;
}

export function parseJobAnalysis(raw: string): JobAnalysis {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Job analysis response was not valid JSON");
  }

  const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;

  const themes = Array.isArray(parsed.themes)
    ? parsed.themes.map((item) => String(item).trim()).filter(Boolean).slice(0, 5)
    : [];

  const mustHaveTech = Array.isArray(parsed.mustHaveTech)
    ? parsed.mustHaveTech.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
    : Array.isArray(parsed.must_have_tech)
      ? parsed.must_have_tech.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
      : [];

  const roleFamilyRaw = String(
    parsed.roleFamily ?? parsed.role_family ?? "",
  )
    .trim()
    .toLowerCase();

  const validFamilies = new Set([
    "engineering",
    "design",
    "product",
    "data",
    "marketing",
    "operations",
    "other",
  ]);

  const roleFamily = validFamilies.has(roleFamilyRaw)
    ? (roleFamilyRaw as JobRoleFamily)
    : "other";

  const processPractices = Array.isArray(parsed.processPractices)
    ? parsed.processPractices.map((item) => String(item).trim()).filter(Boolean).slice(0, 6)
    : Array.isArray(parsed.process_practices)
      ? parsed.process_practices.map((item) => String(item).trim()).filter(Boolean).slice(0, 6)
      : [];

  const requiresAiToolsMention =
    parsed.requiresAiToolsMention === true ||
    parsed.requires_ai_tools_mention === true;

  const analysis: JobAnalysis = {
    company: String(parsed.company ?? "Unknown").trim() || "Unknown",
    title: String(parsed.title ?? "Not specified").trim() || "Not specified",
    roleType: String(parsed.roleType ?? parsed.role_type ?? "").trim(),
    roleFamily,
    themes,
    mustHaveTech,
    domain: String(parsed.domain ?? "").trim(),
    seniority: String(parsed.seniority ?? "").trim(),
    processPractices,
    domainAdjacency: String(
      parsed.domainAdjacency ?? parsed.domain_adjacency ?? "",
    ).trim(),
    requiresAiToolsMention,
    aiToolsLabel: String(parsed.aiToolsLabel ?? parsed.ai_tools_label ?? "").trim(),
  };

  return {
    ...analysis,
    roleFamily: inferRoleFamily(analysis),
  };
}

export const EMPTY_JOB_ANALYSIS: JobAnalysis = {
  company: "Unknown",
  title: "Not specified",
  roleType: "",
  roleFamily: "other",
  themes: [],
  mustHaveTech: [],
  domain: "",
  seniority: "",
  processPractices: [],
  domainAdjacency: "",
  requiresAiToolsMention: false,
  aiToolsLabel: "",
};
