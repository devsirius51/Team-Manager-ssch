import type { Database } from "@/types/database";
import type { JobLink, JobLinkProfileTag } from "@/modules/job-links/types";
import { countsAsProfileAppliedApplication } from "@/server/applications/application-status";
import {
  EmploymentType,
  JobSourceType,
  JobStatus,
  WorkMode,
} from "@/types";

type JobRow = Database["public"]["Tables"]["jobs"]["Row"];
type TagRow = Database["public"]["Tables"]["job_profile_tags"]["Row"];

interface ApplicationKey {
  job_id: string;
  candidate_profile_id: string;
  status?: string | null;
}

function mapWorkMode(value: JobRow["work_mode"]): WorkMode {
  if (value === "onsite") return WorkMode.ONSITE;
  if (value === "hybrid") return WorkMode.HYBRID;
  return WorkMode.REMOTE;
}

function mapEmploymentType(value: JobRow["employment_type"]): EmploymentType {
  if (value === "contract") return EmploymentType.CONTRACT;
  if (value === "part_time") return EmploymentType.PART_TIME;
  return EmploymentType.FULL_TIME;
}

function mapSourceType(value: JobRow["source_type"]): JobSourceType {
  if (value === "linkedin") return JobSourceType.LINKEDIN;
  if (value === "joblight") return JobSourceType.JOBLIGHT;
  return JobSourceType.MANUAL;
}

function mapJobStatus(value: JobRow["status"]): JobStatus {
  switch (value) {
    case "new":
      return JobStatus.NEW;
    case "available":
      return JobStatus.AVAILABLE;
    case "claimed":
      return JobStatus.CLAIMED;
    case "applied":
      return JobStatus.APPLIED;
    case "closed":
      return JobStatus.CLOSED;
    case "expired":
      return JobStatus.EXPIRED;
    default:
      return JobStatus.AVAILABLE;
  }
}

export function buildProfileTags(
  job: JobRow,
  activeProfileIds: string[],
  tags: TagRow[],
  applications: ApplicationKey[],
): JobLinkProfileTag[] {
  const jobTags = tags.filter((tag) => tag.job_id === job.id);

  return activeProfileIds.map((profileId) => {
    const tag = jobTags.find((row) => row.candidate_profile_id === profileId);
    const appliedFromApp = applications.some(
      (app) =>
        app.job_id === job.id &&
        app.candidate_profile_id === profileId &&
        countsAsProfileAppliedApplication(app.status),
    );
    const applied = appliedFromApp || (tag?.applied ?? false);

    if (tag) {
      return {
        profileId,
        applied,
        skipReason: tag.skip_reason,
      };
    }

    return {
      profileId,
      applied,
      skipReason: job.skip_reason,
    };
  });
}

export function mapJobRowToJobLink(
  job: JobRow,
  activeProfileIds: string[],
  tags: TagRow[],
  applications: ApplicationKey[],
  addedByName?: string | null,
  applyBlockedByName?: string | null,
): JobLink {
  const postedAt = job.posted_at ?? job.created_at;
  const scrapedAt = job.scraped_at ?? job.created_at;

  return {
    id: job.id,
    url: job.url,
    role: job.title,
    company: job.company,
    postedAt,
    scrapedAt,
    workMode: mapWorkMode(job.work_mode),
    location: job.location ?? "",
    sourceType: mapSourceType(job.source_type),
    description: job.description ?? "",
    techStack: job.tech_stack ?? [],
    status: mapJobStatus(job.status),
    employmentType: mapEmploymentType(job.employment_type),
    experienceLevel: job.experience_level ?? undefined,
    salaryRange: job.salary_range ?? undefined,
    skipReason: job.skip_reason,
    addedById: job.added_by_id ?? null,
    addedByName: addedByName ?? undefined,
    profileTags: buildProfileTags(job, activeProfileIds, tags, applications),
    applyBlocked: job.apply_blocked_reason
      ? {
          reason: job.apply_blocked_reason,
          flaggedAt: job.apply_blocked_at ?? job.updated_at,
          flaggedByName: applyBlockedByName ?? undefined,
        }
      : null,
  };
}
