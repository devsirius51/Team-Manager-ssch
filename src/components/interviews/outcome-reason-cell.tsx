import { formatInterviewOutcomeReason } from "@/lib/interviews/outcome-reasons";
import { Interview } from "@/types";

export function OutcomeReasonCell({
  interview,
}: {
  interview: Pick<Interview, "outcome" | "outcomeReason" | "outcomeReasonNote">;
}) {
  const reason = formatInterviewOutcomeReason(interview);

  if (!reason) {
    return <span className="text-xs text-content-muted">—</span>;
  }

  return (
    <div className="max-w-[220px]">
      <p className="text-xs font-medium text-content">{reason.label}</p>
      {reason.note ? (
        <p className="mt-0.5 text-[11px] leading-snug text-content-muted" title={reason.note}>
          {reason.note}
        </p>
      ) : null}
    </div>
  );
}
