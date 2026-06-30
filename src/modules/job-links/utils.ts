import { JobStatus, NotApplyingReason, Profile, UserRole, WorkMode } from "@/types";
import type { JobPoolStatusCounts } from "@/types/dashboard";
import { canApplyForJobs } from "@/lib/auth/scope";
import { JobLink, JobLinkFilters, JobLinkProfileTag } from "@/modules/job-links/types";
import {
  deriveProfileApplyStatus,
  isCouldNotApplyReason,
  type ProfileApplyStatus,
} from "@/modules/job-links/apply-status";
import {
  getSkipReasonLabel as resolveSkipReasonLabel,
} from "@/modules/job-links/skip-reasons/catalog";
import { EXPLICIT_ELIGIBLE_VALUE } from "@/modules/job-links/skip-reasons/types";

const NO_MATCH = NotApplyingReason.NO_MATCHING_PROFILE;

type ProfileTagOverrideInput =
  | string
  | null
  | { skipReason?: string | null; applied?: boolean };

/** Build profile tags — global skip applies to all unless overridden per profile */
export function buildProfileTags(
  globalSkip: string | null,
  overrides?: Partial<Record<string, ProfileTagOverrideInput>>,
): JobLinkProfileTag[] {
  const profileIds = ["p-1", "p-2", "p-3"];
  return profileIds.map((profileId) => {
    const raw = overrides?.[profileId];
    if (raw === undefined) {
      return {
        profileId,
        applied: false,
        skipReason: globalSkip,
      };
    }
    if (typeof raw === "string" || raw === null) {
      return {
        profileId,
        applied: false,
        skipReason: raw,
      };
    }
    return {
      profileId,
      applied: raw.applied ?? false,
      skipReason: raw.skipReason ?? null,
    };
  });
}

export function getProfileTag(
  job: JobLink,
  profileId: string,
): JobLinkProfileTag | undefined {
  return job.profileTags?.find((t) => t.profileId === profileId);
}

export function isProfileApplied(job: JobLink, profileId: string): boolean {
  return getProfileApplyStatus(job, profileId) === "applied";
}

export function getProfileApplyStatus(
  job: JobLink,
  profileId: string,
): ProfileApplyStatus {
  const tag = getProfileTag(job, profileId);
  if (!tag) {
    return "not_explored";
  }
  return deriveProfileApplyStatus(tag.applied, tag.skipReason);
}

export { isCouldNotApplyReason, type ProfileApplyStatus } from "@/modules/job-links/apply-status";

/** Policy-level skip (onsite, hybrid, expired) — not editable per profile */
export function getPolicySkipReason(job: JobLink): string | null {
  if (job.workMode === WorkMode.ONSITE) return NotApplyingReason.ONSITE;
  if (job.workMode === WorkMode.HYBRID) return NotApplyingReason.HYBRID;
  if (job.status === JobStatus.EXPIRED) return NotApplyingReason.EXPIRED;
  return null;
}

/** Effective skip reason for a profile (policy + per-profile tag, when not applied) */
export function getEffectiveProfileSkipReason(
  job: JobLink,
  profileId: string,
): string | null {
  const policy = getPolicySkipReason(job);
  if (policy) return policy;

  const tag = getProfileTag(job, profileId);
  if (tag?.applied) return null;

  if (tag) return tag.skipReason;

  return job.skipReason;
}

export function isProfileMarkedEligible(
  job: JobLink,
  profileId: string,
): boolean {
  return getEffectiveProfileSkipReason(job, profileId) === EXPLICIT_ELIGIBLE_VALUE;
}

export function isJobLinkEligibleForProfile(
  job: JobLink,
  profileId: string,
): boolean {
  if (isProfileApplied(job, profileId)) return false;
  return isProfileMarkedEligible(job, profileId);
}

/** Eligible if any profile was explicitly marked eligible and not yet applied */
export function isJobLinkEligible(job: JobLink): boolean {
  if (job.status === JobStatus.EXPIRED) return false;

  if (job.profileTags?.length) {
    return job.profileTags.some(
      (t) => !t.applied && t.skipReason === EXPLICIT_ELIGIBLE_VALUE,
    );
  }

  return job.skipReason === EXPLICIT_ELIGIBLE_VALUE;
}

export function countProfileApplicationStatus(
  jobs: JobLink[],
  profileId: string,
): {
  all: number;
  applied: number;
  not_explored: number;
  could_not_apply: number;
} {
  let applied = 0;
  let not_explored = 0;
  let could_not_apply = 0;

  for (const job of jobs) {
    const status = getProfileApplyStatus(job, profileId);
    if (status === "applied") applied += 1;
    else if (status === "could_not_apply") could_not_apply += 1;
    else not_explored += 1;
  }

  return {
    all: jobs.length,
    applied,
    not_explored,
    could_not_apply,
  };
}

const BIDDER_JOB_STATUS_PRIORITY: Record<ProfileApplyStatus, number> = {
  applied: 3,
  could_not_apply: 2,
  not_explored: 1,
};

/**
 * Resolve one status per job for a bidder who may have multiple assigned profiles.
 * Uses the most advanced status (applied > couldn't apply > not explored).
 */
export function getBidderJobApplyStatus(
  job: JobLink,
  profileIds: string[],
): ProfileApplyStatus {
  if (profileIds.length === 0) return "not_explored";

  let best: ProfileApplyStatus = "not_explored";
  let bestRank = 0;

  for (const profileId of profileIds) {
    const status = getProfileApplyStatus(job, profileId);
    const rank = BIDDER_JOB_STATUS_PRIORITY[status];
    if (rank > bestRank) {
      best = status;
      bestRank = rank;
    }
  }

  return best;
}

/** Count job pool statuses for a bidder across the full shared job list. */
export function countBidderJobPoolStatus(
  jobs: JobLink[],
  profileIds: string[],
): JobPoolStatusCounts {
  let applied = 0;
  let not_explored = 0;
  let could_not_apply = 0;

  for (const job of jobs) {
    const status = getBidderJobApplyStatus(job, profileIds);
    if (status === "applied") applied += 1;
    else if (status === "could_not_apply") could_not_apply += 1;
    else not_explored += 1;
  }

  return {
    all: jobs.length,
    applied,
    not_explored,
    could_not_apply,
  };
}

export function matchesEligibility(job: JobLink, filters: JobLinkFilters): boolean {
  const profileId =
    filters.profileId && filters.profileId !== "all" ? filters.profileId : null;

  if (profileId) {
    const status = getProfileApplyStatus(job, profileId);

    if (filters.eligibility === "applied" && status !== "applied") {
      return false;
    }
    if (filters.eligibility === "not_explored" && status !== "not_explored") {
      return false;
    }
    if (filters.eligibility === "could_not_apply" && status !== "could_not_apply") {
      return false;
    }
    /** @deprecated use not_explored */
    if (filters.eligibility === "not_applied" && status !== "not_explored") {
      return false;
    }

    const eligible = isJobLinkEligibleForProfile(job, profileId);
    if (filters.eligibility === "eligible" && !eligible) {
      return false;
    }
    if (filters.eligibility === "skipped" && eligible) {
      return false;
    }
    return true;
  }

  if (filters.eligibility === "eligible" && !isJobLinkEligible(job)) {
    return false;
  }
  if (filters.eligibility === "skipped" && isJobLinkEligible(job)) {
    return false;
  }
  return true;
}

/** @deprecated Use getSkipReasonLabel from skip-reasons/catalog */
export function skipReasonLabel(reasonId: string): string {
  return resolveSkipReasonLabel(reasonId);
}

/** Used by scraper ingest to derive skip reason from job attributes */
export function deriveSkipReason(
  workMode: WorkMode,
  status: JobStatus,
  overrides?: { alreadyApplied?: boolean; noProfile?: boolean },
): string | null {
  if (workMode === WorkMode.ONSITE) return NotApplyingReason.ONSITE;
  if (workMode === WorkMode.HYBRID) return NotApplyingReason.HYBRID;
  if (status === JobStatus.EXPIRED) return NotApplyingReason.EXPIRED;
  if (overrides?.alreadyApplied) return NotApplyingReason.ALREADY_APPLIED;
  if (overrides?.noProfile) return NotApplyingReason.NO_MATCHING_PROFILE;
  return null;
}

export function canEditSkipReason(role: string): boolean {
  return canApplyForJobs(role as UserRole);
}

export function canEditAppliedStatus(role: string): boolean {
  return canApplyForJobs(role as UserRole);
}

/** Profile to attach when a bidder opens a job application link */
export function resolveApplyProfile(
  job: JobLink,
  profiles: Profile[],
  selectedProfileId: string | "all",
): Profile | null {
  if (selectedProfileId !== "all") {
    return profiles.find((profile) => profile.id === selectedProfileId) ?? null;
  }

  const eligible = profiles.filter((profile) =>
    isProfileMarkedEligible(job, profile.id),
  );
  if (eligible.length === 1) return eligible[0];
  if (profiles.length === 1) return profiles[0];

  return null;
}

export { NO_MATCH };
