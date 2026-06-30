import { api } from "@/lib/api/client";
import { notifyJobPoolChanged } from "@/modules/job-links/job-pool-sync";
import { appendJobLinkFiltersToSearchParams } from "@/modules/job-links/parse-pool-filters";
import type { JobLinkFilters } from "@/modules/job-links/types";
import type { BulkCreateJobsResult, BulkDeleteJobsResult, JobApplyContextResponse, JobPoolResponse } from "@/types/jobs-pool";
import type { JobLinkSpreadsheetRow } from "@/lib/jobs/job-link-utils";
import { EmploymentType, WorkMode } from "@/types";

function appendFilterParams(params: URLSearchParams, filters: JobLinkFilters) {
  appendJobLinkFiltersToSearchParams(params, filters);
}

export function fetchJobPool(
  filters: JobLinkFilters,
  page: number,
  limit: number,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  appendFilterParams(params, filters);
  return api<JobPoolResponse>(`/jobs?${params}`);
}

export function updateJobSkipReason(jobId: string, skipReason: string | null) {
  return api<{ ok: true }>(`/jobs/${jobId}`, {
    method: "PATCH",
    body: JSON.stringify({ skipReason }),
  });
}

export async function updateJobApplyBlocked(jobId: string, reason: string | null) {
  const result = await api<{ ok: true }>(`/jobs/${jobId}/apply-blocked`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });

  notifyJobPoolChanged({ jobId, profileId: "" });
  return result;
}

import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";

export async function updateJobProfileTag(
  jobId: string,
  profileId: string,
  input: {
    applied?: boolean;
    skipReason?: string | null;
    applyStatus?: ProfileApplyStatus;
    failureReason?: string | null;
    applyPackage?: {
      jobDescription: string;
      downloadId?: string;
      resumePdfBase64?: string;
      resumeFileName: string;
      resumeLabel: string;
    };
  },
) {
  const result = await api<{ ok: true }>(`/jobs/${jobId}/profile-tags`, {
    method: "PATCH",
    body: JSON.stringify({ profileId, ...input }),
  });

  notifyJobPoolChanged({
    jobId,
    profileId,
    applyStatus: input.applyStatus,
  });

  return result;
}

export function askJobAssistant(
  jobId: string,
  input: {
    profileId: string;
    jobDescription: string;
    question: string;
    messages?: { role: "user" | "assistant"; content: string }[];
  },
) {
  return api<{ answer: string }>(`/jobs/${jobId}/assistant`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface CreateJobPayload {
  title: string;
  company: string;
  url: string;
  location?: string;
  description?: string;
  workMode?: WorkMode;
  employmentType?: EmploymentType;
}

export function createManualJob(payload: CreateJobPayload) {
  return api<{ id: string }>("/jobs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteJob(jobId: string) {
  return api<{ ok: true }>(`/jobs/${jobId}`, {
    method: "DELETE",
  });
}

export function bulkDeleteJobs(jobIds: string[]) {
  return api<BulkDeleteJobsResult>("/jobs/bulk", {
    method: "DELETE",
    body: JSON.stringify({ ids: jobIds }),
  });
}

export function bulkCreateJobs(rows: JobLinkSpreadsheetRow[], skill: string) {
  const payload = rows
    .map((row) => ({
      date: row.date || undefined,
      url: row.url.trim(),
    }))
    .filter((row) => row.url);

  return api<BulkCreateJobsResult>("/jobs", {
    method: "POST",
    body: JSON.stringify({ rows: payload, skill }),
  });
}

export function bulkCreateBidderJobs(rows: JobLinkSpreadsheetRow[], skill: string) {
  const payload = rows
    .map((row) => ({
      date: row.date || undefined,
      url: row.url.trim(),
    }))
    .filter((row) => row.url);

  return api<BulkCreateJobsResult>("/jobs/bidder", {
    method: "POST",
    body: JSON.stringify({ rows: payload, skill }),
  });
}

export function fetchBidderJobPool(
  filters: JobLinkFilters,
  page: number,
  limit: number,
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  appendFilterParams(params, filters);
  return api<JobPoolResponse>(`/jobs/bidder?${params}`);
}

export function fetchJobApplyContext(jobId: string, profileId: string) {
  const params = new URLSearchParams({ profileId });
  return api<JobApplyContextResponse>(`/jobs/${jobId}/apply-context?${params}`);
}
