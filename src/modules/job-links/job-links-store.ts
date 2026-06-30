import { mockJobLinks } from "@/modules/job-links/mock-data";
import { JobLink, JobLinkProfileTag } from "@/modules/job-links/types";
import { EXPLICIT_ELIGIBLE_VALUE } from "@/modules/job-links/skip-reasons/types";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import { isCouldNotApplyReason } from "@/modules/job-links/apply-status";

const GLOBAL_OVERRIDES_KEY = "agency-job-skip-reasons";
const PROFILE_OVERRIDES_KEY = "agency-job-profile-overrides";

interface JobSkipOverride {
  skipReason: string | null;
}

export interface ProfileTagOverride {
  applied?: boolean;
  skipReason?: string | null;
}

function profileOverrideKey(jobId: string, profileId: string) {
  return `${jobId}:${profileId}`;
}

function loadGlobalOverrides(): Record<string, JobSkipOverride> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(GLOBAL_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, JobSkipOverride>) : {};
  } catch {
    return {};
  }
}

function saveGlobalOverrides(overrides: Record<string, JobSkipOverride>) {
  localStorage.setItem(GLOBAL_OVERRIDES_KEY, JSON.stringify(overrides));
}

function loadProfileOverrides(): Record<string, ProfileTagOverride> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ProfileTagOverride>) : {};
  } catch {
    return {};
  }
}

function saveProfileOverrides(overrides: Record<string, ProfileTagOverride>) {
  localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(overrides));
}

function mergeProfileTag(
  jobId: string,
  tag: JobLinkProfileTag,
  profileOverrides: Record<string, ProfileTagOverride>,
): JobLinkProfileTag {
  const override = profileOverrides[profileOverrideKey(jobId, tag.profileId)];
  if (!override) return tag;
  return {
    ...tag,
    applied: override.applied ?? tag.applied,
    skipReason:
      override.skipReason !== undefined ? override.skipReason : tag.skipReason,
  };
}

export function getMergedJobLinks(): JobLink[] {
  const globalOverrides = loadGlobalOverrides();
  const profileOverrides = loadProfileOverrides();

  return mockJobLinks.map((job) => {
    const globalOverride = globalOverrides[job.id];
    const profileTags = job.profileTags.map((tag) =>
      mergeProfileTag(job.id, tag, profileOverrides),
    );

    return {
      ...job,
      profileTags,
      ...(globalOverride !== undefined
        ? { skipReason: globalOverride.skipReason }
        : {}),
    };
  });
}

export function getMergedJobLinkById(id: string): JobLink | undefined {
  return getMergedJobLinks().find((j) => j.id === id);
}

export function setJobSkipReason(jobId: string, skipReason: string | null) {
  const overrides = loadGlobalOverrides();
  overrides[jobId] = { skipReason };
  saveGlobalOverrides(overrides);
}

export function setProfileApplied(
  jobId: string,
  profileId: string,
  applied: boolean,
) {
  const overrides = loadProfileOverrides();
  const key = profileOverrideKey(jobId, profileId);
  const existing = overrides[key] ?? {};
  overrides[key] = {
    ...existing,
    applied,
    ...(applied ? { skipReason: null } : {}),
  };
  saveProfileOverrides(overrides);
}

export function setProfileApplyStatus(
  jobId: string,
  profileId: string,
  status: ProfileApplyStatus,
  failureReason?: string | null,
) {
  if (status === "applied") {
    setProfileApplied(jobId, profileId, true);
    return;
  }

  const overrides = loadProfileOverrides();
  const key = profileOverrideKey(jobId, profileId);
  const existing = overrides[key] ?? {};

  if (status === "could_not_apply") {
    overrides[key] = {
      ...existing,
      applied: false,
      skipReason: failureReason ?? existing.skipReason ?? null,
    };
    saveProfileOverrides(overrides);
    return;
  }

  const preservedEligible =
    existing.skipReason === EXPLICIT_ELIGIBLE_VALUE
      ? EXPLICIT_ELIGIBLE_VALUE
      : isCouldNotApplyReason(existing.skipReason)
        ? null
        : (existing.skipReason ?? null);

  overrides[key] = {
    ...existing,
    applied: false,
    skipReason: preservedEligible,
  };
  saveProfileOverrides(overrides);
}

export function setProfileSkipReason(
  jobId: string,
  profileId: string,
  skipReason: string | null,
) {
  const overrides = loadProfileOverrides();
  const key = profileOverrideKey(jobId, profileId);
  const existing = overrides[key] ?? {};
  overrides[key] = {
    ...existing,
    applied: false,
    skipReason,
  };
  saveProfileOverrides(overrides);
}

export function clearJobSkipOverride(jobId: string) {
  const overrides = loadGlobalOverrides();
  delete overrides[jobId];
  saveGlobalOverrides(overrides);
}
