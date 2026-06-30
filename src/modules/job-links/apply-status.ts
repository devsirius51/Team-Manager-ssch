import { EXPLICIT_ELIGIBLE_VALUE } from "@/modules/job-links/skip-reasons/types";
import { NotApplyingReason } from "@/types";

/** Bidder workflow status for a profile×job in the job pool */
export type ProfileApplyStatus = "not_explored" | "applied" | "could_not_apply";

export const PROFILE_APPLY_STATUS_LABELS: Record<ProfileApplyStatus, string> = {
  not_explored: "Not explored",
  applied: "Applied",
  could_not_apply: "Couldn't apply",
};

const POLICY_SKIP_REASONS = new Set<string>([
  NotApplyingReason.ONSITE,
  NotApplyingReason.HYBRID,
  NotApplyingReason.EXPIRED,
  NotApplyingReason.NO_MATCHING_PROFILE,
]);

export function isCouldNotApplyReason(reason: string | null | undefined): boolean {
  if (!reason) return false;
  if (reason === EXPLICIT_ELIGIBLE_VALUE) return false;
  if (POLICY_SKIP_REASONS.has(reason)) return false;
  return true;
}

export function deriveProfileApplyStatus(
  applied: boolean,
  skipReason: string | null | undefined,
): ProfileApplyStatus {
  if (applied) return "applied";
  if (isCouldNotApplyReason(skipReason)) return "could_not_apply";
  return "not_explored";
}
