import type { ProfileWorkExperience } from "@/types/candidate-profiles";

/** Parse a leading year from common bench date strings (MM/YYYY, YYYY-MM, YYYY). */
export function parseEmploymentYear(dateStr: string | null | undefined): number | null {
  if (!dateStr?.trim()) return null;
  const trimmed = dateStr.trim();

  const slash = trimmed.match(/(\d{1,2})\/(\d{4})/);
  if (slash) return Number(slash[2]);

  const iso = trimmed.match(/(\d{4})-(\d{1,2})/);
  if (iso) return Number(iso[1]);

  const yearOnly = trimmed.match(/^(\d{4})$/);
  if (yearOnly) return Number(yearOnly[1]);

  return null;
}

export function roleYearRange(exp: ProfileWorkExperience): {
  startYear: number | null;
  endYear: number | null;
} {
  const startYear = parseEmploymentYear(exp.startDate);
  const endYear = exp.isCurrent
    ? new Date().getFullYear()
    : parseEmploymentYear(exp.endDate);
  return { startYear, endYear };
}

type EraBand = "legacy" | "transitional" | "modern" | "current";

function eraBand(endYear: number | null): EraBand {
  if (endYear === null) return "current";
  if (endYear <= 2012) return "legacy";
  if (endYear <= 2016) return "transitional";
  if (endYear <= 2019) return "modern";
  return "current";
}

/**
 * How many roles from the top of the profile are "recent" for concentrating JD stack keywords.
 * Index 0 = most recent role in our bench ordering.
 */
export function isRecentRole(roleIndex: number, totalRoles: number): boolean {
  return roleIndex < Math.min(2, totalRoles);
}

export function buildTechEraGuidance(
  exp: ProfileWorkExperience,
  roleIndex: number,
  totalRoles: number,
  primaryStack: string[] = [],
): string {
  const { startYear, endYear } = roleYearRange(exp);
  const end = endYear ?? new Date().getFullYear();
  const band = eraBand(endYear);
  const recent = isRecentRole(roleIndex, totalRoles);

  const lines = [`- Tech era (${startYear ?? "?"}–${exp.isCurrent ? "Present" : endYear ?? "?"}):`];

  switch (band) {
    case "legacy":
      lines.push(
        "  Period-appropriate stack: C#, .NET Framework, ASP.NET/Web Forms, SQL Server, VB6 migrations, Windows Services, IIS, WCF or early REST, on-prem deployments.",
        "  Do NOT use Kubernetes, Golang, gRPC, Docker orchestration, or React as primary stack — they are anachronistic for this era.",
      );
      break;
    case "transitional":
      lines.push(
        "  Period-appropriate stack: C#, .NET 4.x, ASP.NET MVC, SQL Server, early Angular/jQuery, on-prem or early Azure, Team Foundation Server, manual or early CI.",
        "  React or Node only for late-career bullets in this role. No Kubernetes or Golang microservices unless describing a late migration starting after 2014.",
      );
      break;
    case "modern":
      lines.push(
        "  Mix legacy maintenance with modernization: .NET Core early adoption, React SPAs, REST APIs, SQL Server/PostgreSQL, Jenkins or early cloud CI.",
        "  Kubernetes and Golang only if plausible after 2016; avoid claiming years of K8s/gRPC experience if the role ended before 2018.",
      );
      break;
    default:
      lines.push(
        primaryStack.length > 0
          ? `  Modern stack should align with the target job: ${primaryStack.join(", ")}.`
          : "  Modern stack is plausible: cloud-native services, containers, modern web frameworks, CI/CD.",
      );
      break;
  }

  if (recent) {
    const stackHint =
      primaryStack.length > 0
        ? primaryStack.slice(0, 4).join(", ")
        : "target-job technologies";
    lines.push(
      `  This is a RECENT role — concentrate the posting's stack here (${stackHint}) in up to ~80% of this role's scenarios.`,
    );
  } else {
    lines.push(
      "  This is an OLDER role — use period-appropriate tools; only 1–2 bullets may echo target-job stack via migration or overlap, not full retrofit.",
    );
  }

  return lines.join("\n");
}

export function formatTechEraSection(
  experiences: ProfileWorkExperience[],
  primaryStack: string[] = [],
): string {
  if (experiences.length === 0) return "";

  const blocks = experiences.map((exp, index) =>
    buildTechEraGuidance(exp, index, experiences.length, primaryStack),
  );

  return [
    "TECH ERA RULES (credibility — recruiters check dates against stack):",
    "Match tools to when the role took place. Spread target-job stack across recent roles, not every past employer.",
    "",
    ...blocks,
  ].join("\n");
}

/** Technologies that are suspicious when the role ended before the given year. */
const ANACHRONISM_RULES: Array<{ pattern: RegExp; minYear: number; label: string }> = [
  { pattern: /\bkubernetes\b/i, minYear: 2015, label: "Kubernetes" },
  { pattern: /\bk8s\b/i, minYear: 2015, label: "Kubernetes" },
  { pattern: /\bgolang\b|\bgo\b(?=\s+(microservice|service|api))/i, minYear: 2012, label: "Golang" },
  { pattern: /\bgrpc\b/i, minYear: 2016, label: "gRPC" },
  { pattern: /\breact\b/i, minYear: 2014, label: "React" },
  { pattern: /\bdocker\b/i, minYear: 2014, label: "Docker" },
  { pattern: /\btypescript\b/i, minYear: 2014, label: "TypeScript" },
];

export function detectAnachronisticTech(
  bulletText: string,
  endYear: number | null,
): string[] {
  if (endYear === null) return [];
  const issues: string[] = [];
  for (const rule of ANACHRONISM_RULES) {
    if (endYear < rule.minYear && rule.pattern.test(bulletText)) {
      issues.push(`${rule.label} unlikely before ${rule.minYear} (role ended ${endYear})`);
    }
  }
  return issues;
}
