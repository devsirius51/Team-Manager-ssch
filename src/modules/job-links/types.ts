import {
  EmploymentType,
  JobSourceType,
  JobStatus,
  WorkMode,
} from "@/types";

export { WorkMode, EmploymentType };

/** Per-profile apply status for a job link */
export interface JobLinkProfileTag {
  profileId: string;
  /** Bidder marked this profile as having applied to the job */
  applied: boolean;
  /** When not applied: null = unset, EXPLICIT_ELIGIBLE_VALUE = bidder marked eligible, else skip reason id */
  skipReason: string | null;
}

export interface JobLink {
  id: string;
  url: string;
  role: string;
  company: string;
  postedAt: string;
  scrapedAt: string;
  workMode: WorkMode;
  location: string;
  sourceType: JobSourceType;
  description: string;
  /** Required technologies for the role */
  techStack: string[];
  status: JobStatus;
  employmentType: EmploymentType;
  experienceLevel?: string;
  salaryRange?: string;
  claimedByName?: string;
  /**
   * Why we are not applying. null = unset (bidder has not reviewed).
   * EXPLICIT_ELIGIBLE_VALUE = bidder marked eligible. Otherwise a skip reason id.
   */
  skipReason: string | null;
  /** Who manually added this link (null = scrape / legacy import) */
  addedById?: string | null;
  addedByName?: string | null;
  /** Which profiles can apply — each profile tagged separately */
  profileTags: JobLinkProfileTag[];
  /** Team-wide flag when any member could not apply (see jobs.apply_blocked_*) */
  applyBlocked?: {
    reason: string;
    flaggedAt: string;
    flaggedByName?: string | null;
  } | null;
}

export interface JobLinkFilters {
  search?: string;
  workMode?: WorkMode | "all";
  sourceType?: JobSourceType | "all";
  status?: JobStatus | "all";
  employmentType?: EmploymentType | "all";
  /** Filter by apply eligibility (pool view) or apply status (profile view) */
  eligibility?:
    | "all"
    | "eligible"
    | "skipped"
    | "applied"
    | "not_explored"
    | "could_not_apply"
    | "not_applied";
  /** Filter by job posted time (GMT+9) */
  postedDatePreset?: import("@/modules/job-links/date-filter").PostedDatePreset;
  /** YYYY-MM-DD in GMT+9 when postedDatePreset is `custom` */
  postedOn?: string;
  /** YYYY-MM-DDTHH:mm in GMT+9 when postedDatePreset is `custom_range` */
  postedFrom?: string;
  /** YYYY-MM-DDTHH:mm in GMT+9 when postedDatePreset is `custom_range` */
  postedTo?: string;
  /** Filter by a specific profile's eligibility */
  profileId?: string | "all";
  /** Filter by tagged skill / tech stack */
  skill?: string | "all";
  /** Sort by posted date */
  sortOrder?: "newest" | "oldest";
  /** Filter by who added the link (external bidder pool) */
  linkSource?: "all" | "mine" | "team";
  /** Server-side: current bidder when applying linkSource filter */
  viewerBidderId?: string;
}

/** Period-scoped job pool metrics (respects posted-time and other filters). */
export interface JobLinkStats {
  /** Jobs posted in the selected period (and matching other active filters) */
  totalInPeriod: number;
  applied: number;
  eligible: number;
  notExplored: number;
  couldNotApply: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type PaginatedJobLinks = PaginatedResult<JobLink>;

export const DEFAULT_PAGE_SIZE = 15;
export const PAGE_SIZE_OPTIONS = [10, 15, 25, 50] as const;
