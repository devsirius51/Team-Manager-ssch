import { api } from "@/lib/api/client";

export interface JobApplyPackage {
  applicationId: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  jobDescription: string;
  resumeFileName: string | null;
  resumeLabel: string | null;
  hasResume: boolean;
  hasJobDescription: boolean;
  jobAddedAt: string;
  appliedAt: string | null;
  bidderId: string;
  bidderName: string;
}

export function fetchJobApplyPackage(jobId: string, profileId: string) {
  const params = new URLSearchParams({ profileId });
  return api<{ package: JobApplyPackage }>(
    `/jobs/${jobId}/apply-package?${params}`,
  );
}

export function fetchApplicationJobDescription(applicationId: string) {
  return api<{
    jobDescription: string;
    hasResume: boolean;
    resumeFileName: string | null;
  }>(`/applications/${applicationId}/job-description`);
}

export function applicationResumeDownloadUrl(applicationId: string) {
  return `/api/v1/applications/${applicationId}/resume`;
}
