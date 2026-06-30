import type { JobLink, JobLinkStats, PaginatedJobLinks } from "@/modules/job-links/types";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import type { ProfileStatus } from "@/types";
import type { EmploymentType, WorkMode } from "@/types";

export interface CreateJobInput {
  title: string;
  company: string;
  url: string;
  location?: string;
  description?: string;
  workMode?: WorkMode;
  employmentType?: EmploymentType;
  /** Calendar date for posted_at (ISO string from date input) */
  postedAt?: string;
  techStack?: string[];
}

export interface JobLinkRowInput {
  date?: string;
  url: string;
  techStack?: string[];
}

export interface JobPoolProfile {
  id: string;
  displayName: string;
  title: string;
  status: ProfileStatus;
}

export interface JobPoolResponse {
  jobs: PaginatedJobLinks;
  stats: JobLinkStats;
  poolCounts: {
    all: number;
    eligible: number;
    skipped: number;
  };
  profileCounts?: {
    all: number;
    applied: number;
    not_explored: number;
    could_not_apply: number;
  };
  profiles: JobPoolProfile[];
  /** Distinct skills from bench profiles + common presets (for bulk import). */
  skills: string[];
}

export interface BulkCreateJobsResult {
  created: number;
  /** Existing job URL — new skill tag added to tech_stack */
  updated: number;
  /** Same URL and skill already present */
  skipped: number;
  failed: { url: string; reason: string }[];
}

export interface JobApplyContextResponse {
  job: JobLink;
  profiles: JobPoolProfile[];
  profileId: string;
  applyStatus: ProfileApplyStatus;
  /** Draft or saved JD from a prior session on this job/profile */
  savedJobDescription: string | null;
}

export interface BulkDeleteJobsResult {
  deleted: number;
  failed: { id: string; reason: string }[];
}
