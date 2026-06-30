import { mockJobLinks } from "@/modules/job-links/mock-data";

export interface GeneratedJobRow {
  id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  description: string;
  techStack: string[];
  occurredAt: string;
}

export interface GeneratedInterviewRow extends GeneratedJobRow {
  scheduledAt: string;
}

export interface GeneratedChartBucket {
  key: string;
  label: string;
  dateLabel: string;
  appliedJobs: number;
  interviewsScheduled: number;
  offeredJobs: number;
}

/** 6-month baseline for primary profile (Sam Chen) */
const BASELINE = { applied: 359, interviews: 24, offered: 2 };

const PROFILE_FACTOR: Record<string, number> = {
  "p-1": 1,
  "p-2": 0.82,
  "p-3": 0.55,
};

const REFERENCE_DAYS = 183;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatBucketDateLabel(def: BucketDef): string {
  const sameDay = toDateKey(def.start) === toDateKey(def.end);
  if (sameDay) {
    return def.start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return `${formatShortDate(def.start)} – ${formatShortDate(def.end)}, ${def.end.getUTCFullYear()}`;
}

function toDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function pickJob(index: number) {
  const job = mockJobLinks[index % mockJobLinks.length];
  return {
    jobTitle: job.role,
    company: job.company,
    jobUrl: job.url,
    description: job.description,
    techStack: job.techStack,
  };
}

function randomIsoInRange(start: Date, end: Date, seed: number): string {
  const span = end.getTime() - start.getTime();
  const offset = (seed % 10000) / 10000;
  const t = start.getTime() + Math.floor(span * offset);
  const d = new Date(t);
  d.setUTCHours(9 + (seed % 8), (seed * 7) % 60, 0, 0);
  return d.toISOString();
}

export function getTargetCounts(
  profileId: string,
  periodDays: number,
  exactSixMonths: boolean,
): { applied: number; interviews: number; offered: number } {
  const factor = PROFILE_FACTOR[profileId] ?? 0.7;

  if (exactSixMonths) {
    return {
      applied: Math.round(BASELINE.applied * factor),
      interviews: Math.round(BASELINE.interviews * factor),
      offered: Math.max(0, Math.round(BASELINE.offered * factor)),
    };
  }

  const scale = periodDays / REFERENCE_DAYS;
  return {
    applied: Math.max(0, Math.round(BASELINE.applied * scale * factor)),
    interviews: Math.max(0, Math.round(BASELINE.interviews * scale * factor)),
    offered: Math.max(0, Math.round(BASELINE.offered * scale * factor)),
  };
}

function distributeTotal(
  total: number,
  bucketCount: number,
  seedPrefix: string,
): number[] {
  if (bucketCount === 0) return [];
  if (total === 0) return Array(bucketCount).fill(0);

  const weights = Array.from({ length: bucketCount }, (_, i) => {
    const h = hashSeed(`${seedPrefix}-${i}`);
    return 0.4 + (h % 100) / 100;
  });
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (w / weightSum) * total);
  const counts = raw.map((v) => Math.floor(v));
  let remainder = total - counts.reduce((a, b) => a + b, 0);
  let i = 0;
  while (remainder > 0) {
    counts[i % bucketCount]++;
    remainder--;
    i++;
  }
  return counts;
}

type BucketDef = { key: string; label: string; start: Date; end: Date };

export function generateReportRows(
  profileId: string,
  start: Date,
  end: Date,
  targets: { applied: number; interviews: number; offered: number },
): {
  appliedJobs: GeneratedJobRow[];
  interviewsScheduled: GeneratedInterviewRow[];
  offeredJobs: GeneratedJobRow[];
} {
  const appliedJobs: GeneratedJobRow[] = [];
  for (let i = 0; i < targets.applied; i++) {
    const job = pickJob(i + hashSeed(profileId));
    appliedJobs.push({
      id: `gen-a-${profileId}-${i}`,
      ...job,
      occurredAt: randomIsoInRange(start, end, hashSeed(`${profileId}-a-${i}`)),
    });
  }
  appliedJobs.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  const interviewIndices = new Set<number>();
  let attempts = 0;
  while (
    interviewIndices.size < targets.interviews &&
    appliedJobs.length > 0 &&
    attempts < targets.interviews * 10
  ) {
    const idx = hashSeed(`${profileId}-i-${attempts}`) % appliedJobs.length;
    interviewIndices.add(idx);
    attempts++;
  }

  const interviewsScheduled: GeneratedInterviewRow[] = [...interviewIndices].map(
    (idx, n) => {
      const app = appliedJobs[idx];
      const scheduledAt = randomIsoInRange(
        new Date(app.occurredAt),
        end,
        hashSeed(`${profileId}-s-${n}`),
      );
      return {
        id: `gen-i-${profileId}-${n}`,
        jobTitle: app.jobTitle,
        company: app.company,
        jobUrl: app.jobUrl,
        description: app.description,
        techStack: app.techStack,
        occurredAt: scheduledAt,
        scheduledAt,
      };
    },
  );
  interviewsScheduled.sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));

  const offeredJobs: GeneratedJobRow[] = [];
  for (let i = 0; i < targets.offered; i++) {
    const src =
      appliedJobs[hashSeed(`${profileId}-o-${i}`) % Math.max(1, appliedJobs.length)];
    const job = src ?? pickJob(i);
    offeredJobs.push({
      id: `gen-o-${profileId}-${i}`,
      jobTitle: job.jobTitle,
      company: job.company,
      jobUrl: job.jobUrl,
      description: job.description,
      techStack: job.techStack,
      occurredAt: randomIsoInRange(
        new Date(start.getTime() + (end.getTime() - start.getTime()) * 0.6),
        end,
        hashSeed(`${profileId}-o-date-${i}`),
      ),
    });
  }
  offeredJobs.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  return { appliedJobs, interviewsScheduled, offeredJobs };
}

export function buildChartFromDistribution(
  defs: BucketDef[],
  profileId: string,
  targets: { applied: number; interviews: number; offered: number },
): GeneratedChartBucket[] {
  const appliedCounts = distributeTotal(
    targets.applied,
    defs.length,
    `${profileId}-applied`,
  );
  const interviewCounts = distributeTotal(
    targets.interviews,
    defs.length,
    `${profileId}-interviews`,
  );
  const offeredCounts = distributeTotal(
    targets.offered,
    defs.length,
    `${profileId}-offered`,
  );

  return defs.map((def, i) => ({
    key: def.key,
    label: def.label,
    dateLabel: formatBucketDateLabel(def),
    appliedJobs: appliedCounts[i],
    interviewsScheduled: interviewCounts[i],
    offeredJobs: offeredCounts[i],
  }));
}
