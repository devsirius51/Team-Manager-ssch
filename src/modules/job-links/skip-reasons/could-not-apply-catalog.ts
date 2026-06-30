import { SkipReasonOption } from "@/modules/job-links/skip-reasons/types";

/** System reasons when a bidder tried but could not complete an application */
export const COULD_NOT_APPLY_REASONS: SkipReasonOption[] = [
  { id: "job_closed", label: "Job closed / no longer accepting", isSystem: true },
  { id: "requires_citizenship", label: "Citizenship / visa requirement", isSystem: true },
  { id: "application_limit", label: "Application limit reached", isSystem: true },
  { id: "portal_error", label: "Portal technical issue", isSystem: true },
  { id: "requires_referral", label: "Requires referral", isSystem: true },
  { id: "missing_requirements", label: "Missing required information", isSystem: true },
  { id: "already_applied_company", label: "Already applied to this company", isSystem: true },
];

export function getCouldNotApplyReasonLabel(
  reasonId: string,
  customCatalog: SkipReasonOption[] = [],
): string {
  const builtIn = COULD_NOT_APPLY_REASONS.find((r) => r.id === reasonId);
  if (builtIn) return builtIn.label;
  const custom = customCatalog.find((r) => r.id === reasonId);
  if (custom) return custom.label;
  return reasonId.replace(/_/g, " ");
}
