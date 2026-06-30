import {
  isPostedDatePreset,
  type PostedDatePreset,
} from "@/modules/job-links/date-filter";
import type { JobLinkFilters } from "@/modules/job-links/types";
import { EmploymentType, JobSourceType, JobStatus, WorkMode } from "@/types";

export function parseJobLinkFiltersFromSearchParams(
  params: URLSearchParams,
): JobLinkFilters {
  const eligibility = params.get("eligibility");
  const profileId = params.get("profileId");
  const postedDatePreset = params.get("postedDatePreset");

  return {
    search: params.get("search") ?? undefined,
    workMode: (params.get("workMode") as WorkMode | "all" | null) ?? undefined,
    sourceType:
      (params.get("sourceType") as JobSourceType | "all" | null) ?? undefined,
    status: (params.get("status") as JobStatus | "all" | null) ?? undefined,
    employmentType:
      (params.get("employmentType") as EmploymentType | "all" | null) ?? undefined,
    eligibility:
      (eligibility as JobLinkFilters["eligibility"] | null) ?? undefined,
    profileId: (profileId as JobLinkFilters["profileId"] | null) ?? undefined,
    skill: params.get("skill") ?? undefined,
    postedDatePreset:
      postedDatePreset && isPostedDatePreset(postedDatePreset)
        ? postedDatePreset
        : undefined,
    postedOn: params.get("postedOn") ?? undefined,
    postedFrom: params.get("postedFrom") ?? undefined,
    postedTo: params.get("postedTo") ?? undefined,
    sortOrder:
      (params.get("sortOrder") as JobLinkFilters["sortOrder"] | null) ?? undefined,
    linkSource:
      (params.get("linkSource") as JobLinkFilters["linkSource"] | null) ?? undefined,
  };
}

export function appendJobLinkFiltersToSearchParams(
  params: URLSearchParams,
  filters: JobLinkFilters,
): void {
  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  } else {
    params.delete("search");
  }

  if (filters.workMode && filters.workMode !== "all") {
    params.set("workMode", filters.workMode);
  } else {
    params.delete("workMode");
  }

  if (filters.sourceType && filters.sourceType !== "all") {
    params.set("sourceType", filters.sourceType);
  } else {
    params.delete("sourceType");
  }

  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  } else {
    params.delete("status");
  }

  if (filters.employmentType && filters.employmentType !== "all") {
    params.set("employmentType", filters.employmentType);
  } else {
    params.delete("employmentType");
  }

  if (filters.eligibility && filters.eligibility !== "all") {
    params.set("eligibility", filters.eligibility);
  } else {
    params.delete("eligibility");
  }

  if (filters.profileId && filters.profileId !== "all") {
    params.set("profileId", filters.profileId);
  } else {
    params.delete("profileId");
  }

  if (filters.skill && filters.skill !== "all") {
    params.set("skill", filters.skill);
  } else {
    params.delete("skill");
  }

  if (filters.postedDatePreset && filters.postedDatePreset !== "all") {
    params.set("postedDatePreset", filters.postedDatePreset as PostedDatePreset);
  } else {
    params.delete("postedDatePreset");
  }

  if (filters.postedOn) {
    params.set("postedOn", filters.postedOn);
  } else {
    params.delete("postedOn");
  }

  if (filters.postedFrom) {
    params.set("postedFrom", filters.postedFrom);
  } else {
    params.delete("postedFrom");
  }

  if (filters.postedTo) {
    params.set("postedTo", filters.postedTo);
  } else {
    params.delete("postedTo");
  }

  if (filters.sortOrder && filters.sortOrder !== "newest") {
    params.set("sortOrder", filters.sortOrder);
  } else {
    params.delete("sortOrder");
  }

  if (filters.linkSource && filters.linkSource !== "all") {
    params.set("linkSource", filters.linkSource);
  } else {
    params.delete("linkSource");
  }
}
