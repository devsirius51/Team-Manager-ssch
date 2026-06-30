import type { ApplicationCaptureListItem } from "@/types/application-captures";

export function buildJobCaptureIndex(
  captures: ApplicationCaptureListItem[],
  profileId?: string | null,
): Map<string, ApplicationCaptureListItem[]> {
  const index = new Map<string, ApplicationCaptureListItem[]>();

  for (const capture of captures) {
    if (profileId && capture.candidateProfileId !== profileId) {
      continue;
    }

    const key = profileId ? `${capture.jobId}:${profileId}` : capture.jobId;
    const list = index.get(key) ?? [];
    list.push(capture);
    index.set(key, list);
  }

  for (const [key, list] of index) {
    list.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
    index.set(key, list);
  }

  return index;
}

export function getJobCaptures(
  index: Map<string, ApplicationCaptureListItem[]>,
  jobId: string,
  profileId?: string | null,
): ApplicationCaptureListItem[] {
  const key = profileId ? `${jobId}:${profileId}` : jobId;
  return index.get(key) ?? [];
}
