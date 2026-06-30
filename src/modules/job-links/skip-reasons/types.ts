export interface SkipReasonOption {
  id: string;
  label: string;
  /** Built-in reasons cannot be deleted by bidders */
  isSystem: boolean;
}

export const ADD_NEW_REASON_VALUE = "__add_new__";
/** Bidder explicitly marked this job as eligible to apply */
export const EXPLICIT_ELIGIBLE_VALUE = "__eligible__";
/** Select placeholder — not persisted */
export const UNSET_REASON_VALUE = "__unset__";
/** @deprecated Use EXPLICIT_ELIGIBLE_VALUE */
export const ELIGIBLE_REASON_VALUE = EXPLICIT_ELIGIBLE_VALUE;
