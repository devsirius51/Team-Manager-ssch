import {
  Interview,
  InterviewFailedReason,
  InterviewOutcome,
  InterviewOutcomeReason,
  InterviewWithdrawnReason,
} from "@/types";

export const INTERVIEW_FAILED_REASON_LABELS: Record<InterviewFailedReason, string> = {
  [InterviewFailedReason.TECHNICAL_GAP]: "Technical skills gap",
  [InterviewFailedReason.EXPERIENCE_MISMATCH]: "Experience mismatch",
  [InterviewFailedReason.COMMUNICATION]: "Communication concerns",
  [InterviewFailedReason.CULTURE_FIT]: "Culture fit",
  [InterviewFailedReason.OTHER]: "Other",
};

export const INTERVIEW_WITHDRAWN_REASON_LABELS: Record<
  InterviewWithdrawnReason,
  string
> = {
  [InterviewWithdrawnReason.CANDIDATE_WITHDREW]: "Candidate withdrew",
  [InterviewWithdrawnReason.ACCEPTED_OTHER_OFFER]: "Accepted another offer",
  [InterviewWithdrawnReason.ROLE_FILLED]: "Role filled or closed",
  [InterviewWithdrawnReason.SCHEDULING_CONFLICT]: "Scheduling conflict",
  [InterviewWithdrawnReason.AGENCY_DECISION]: "Agency decision",
  [InterviewWithdrawnReason.OTHER]: "Other",
};

export const INTERVIEW_OUTCOME_REASON_LABELS: Record<
  InterviewOutcomeReason,
  string
> = {
  ...INTERVIEW_FAILED_REASON_LABELS,
  ...INTERVIEW_WITHDRAWN_REASON_LABELS,
};

export function outcomeRequiresReason(outcome: InterviewOutcome): boolean {
  return (
    outcome === InterviewOutcome.FAILED || outcome === InterviewOutcome.WITHDRAWN
  );
}

export function getOutcomeReasonLabel(
  reason: InterviewOutcomeReason | undefined,
): string | null {
  if (!reason) return null;
  return INTERVIEW_OUTCOME_REASON_LABELS[reason] ?? null;
}

export function formatInterviewOutcomeReason(
  interview: Pick<
    Interview,
    "outcome" | "outcomeReason" | "outcomeReasonNote"
  >,
): { label: string; note?: string } | null {
  if (!outcomeRequiresReason(interview.outcome)) return null;

  const label = getOutcomeReasonLabel(interview.outcomeReason);
  if (!label && !interview.outcomeReasonNote) return null;

  return {
    label: label ?? "Reason not recorded",
    note: interview.outcomeReasonNote,
  };
}
