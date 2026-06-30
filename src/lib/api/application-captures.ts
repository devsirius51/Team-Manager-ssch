import { api } from "@/lib/api/client";
import type { ApplicationCaptureListItem } from "@/types/application-captures";

export function fetchApplicationCaptures(options?: {
  jobId?: string;
  profileId?: string;
}): Promise<{ captures: ApplicationCaptureListItem[] }> {
  const params = new URLSearchParams();
  if (options?.jobId) params.set("jobId", options.jobId);
  if (options?.profileId) params.set("profileId", options.profileId);
  const query = params.toString();

  return api<{ captures: ApplicationCaptureListItem[] }>(
    `/application-captures${query ? `?${query}` : ""}`,
  );
}

export function applicationCaptureFileUrl(captureId: string): string {
  return `/api/v1/application-captures/${captureId}/file`;
}
