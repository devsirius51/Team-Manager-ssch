import { ApplicationStatus } from "@/types";

/** Draft JD saves while preparing a resume must not count as "applied" in the job pool. */
export function countsAsProfileAppliedApplication(
  status: string | null | undefined,
): boolean {
  if (!status) return false;
  return (
    status !== ApplicationStatus.DRAFT && status !== ApplicationStatus.WITHDRAWN
  );
}
