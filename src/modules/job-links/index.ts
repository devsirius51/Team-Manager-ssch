export type {
  JobLink,
  JobLinkFilters,
  JobLinkStats,
  PaginatedJobLinks,
  PaginatedResult,
  WorkMode,
  EmploymentType,
} from "@/modules/job-links/types";

export type { SkipReasonOption } from "@/modules/job-links/skip-reasons/types";

export { DEFAULT_PAGE_SIZE } from "@/modules/job-links/types";
export { mockJobLinks } from "@/modules/job-links/mock-data";
export {
  listJobLinks,
  listJobLinksPaginated,
  getJobLinkById,
  getJobLinkStats,
  fetchJobLinksPaginated,
  fetchJobLinkById,
} from "@/modules/job-links/job-links.service";
export {
  isJobLinkEligible,
  skipReasonLabel,
  deriveSkipReason,
  canEditSkipReason,
  buildProfileTags,
  getProfileTag,
  getEffectiveProfileSkipReason,
  getPolicySkipReason,
  isJobLinkEligibleForProfile,
  isProfileApplied,
  getProfileApplyStatus,
  matchesEligibility,
  countProfileApplicationStatus,
} from "@/modules/job-links/utils";
export {
  computeJobLinkStats,
  countPoolApplicationStatus,
  filterJobLinks,
  getOrgJobApplyStatus,
  paginateJobLinks,
} from "@/modules/job-links/filter-jobs";
export type { JobLinkProfileTag } from "@/modules/job-links/types";
export { JobLinkProfileTags } from "@/modules/job-links/components/job-link-profile-tags";
export { ProfileAppliedSelect } from "@/modules/job-links/components/profile-applied-select";
export { ProfileApplicationStatusSelect } from "@/modules/job-links/components/profile-application-status-select";
export {
  PROFILE_APPLY_STATUS_LABELS,
  type ProfileApplyStatus,
} from "@/modules/job-links/apply-status";
export {
  getAllSkipReasons,
  getSkipReasonLabel,
  addCustomSkipReason,
  SYSTEM_SKIP_REASONS,
} from "@/modules/job-links/skip-reasons/catalog";

export {
  POSTED_DATE_PRESET_LABELS,
  POSTED_DATE_PRESET_GROUPS,
  matchesPostedDateFilter,
  postedDateFilterLabel,
  resolvePostedInstantBounds,
  toPostedDateKey,
  todayPostedDateKey,
  defaultPostedRangeFrom,
  defaultPostedRangeTo,
  isPostedDatePreset,
} from "@/modules/job-links/date-filter";
export type { PostedDatePreset } from "@/modules/job-links/date-filter";

export { JobLinksProvider, useJobLinks } from "@/modules/job-links/job-links-context";
export { JobLinksFilters } from "@/modules/job-links/components/job-links-filters";
export { JobLinksTable } from "@/modules/job-links/components/job-links-table";
export { SkipReasonSelect } from "@/modules/job-links/components/skip-reason-select";
export { WorkModeBadge, workModeLabel } from "@/modules/job-links/components/work-mode-badge";
export {
  SkipReasonBadge,
  SkipReasonBadgeStatic,
  EligibleBadge,
} from "@/modules/job-links/components/skip-reason-badge";
