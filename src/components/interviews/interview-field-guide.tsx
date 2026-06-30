"use client";

import { useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { OutcomeBadge, StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { InterviewOutcome, InterviewStatus } from "@/types";

const INTERVIEW_STATUS_GUIDE: {
  status: InterviewStatus;
  description: string;
}[] = [
  {
    status: InterviewStatus.SCHEDULED,
    description: "On the calendar — caller should prep and attend at the scheduled time.",
  },
  {
    status: InterviewStatus.COMPLETED,
    description: "The call took place. Record an outcome if it is still pending.",
  },
  {
    status: InterviewStatus.CANCELLED,
    description: "Interview was cancelled before it happened (company or agency).",
  },
  {
    status: InterviewStatus.NO_SHOW,
    description: "Someone did not show up as planned — note whether it was the candidate or recruiter.",
  },
];

const INTERVIEW_OUTCOME_GUIDE: {
  outcome: InterviewOutcome;
  description: string;
}[] = [
  {
    outcome: InterviewOutcome.PENDING,
    description: "Not decided yet — set this after the call once you know the result.",
  },
  {
    outcome: InterviewOutcome.PASSED,
    description: "Candidate did well this round. Keep the application moving (next round or offer).",
  },
  {
    outcome: InterviewOutcome.FAILED,
    description: "Candidate did not pass this round. Usually close or mark the application lost. Record a reason.",
  },
  {
    outcome: InterviewOutcome.NEXT_ROUND,
    description: "Cleared this round, but another interview still needs to be scheduled.",
  },
  {
    outcome: InterviewOutcome.WITHDRAWN,
    description: "Candidate or agency pulled out — no further interviews. Record why they withdrew.",
  },
];

export function InterviewFieldGuide() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-surface-elevated shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-medium text-content-secondary">
          <Info className="h-4 w-4 text-primary" />
          Status &amp; outcome guide
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-content-muted transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <p className="mb-4 text-xs text-content-muted">
            Status describes the interview event. Outcome describes the result for the candidate.
            Use them together so pipeline and reporting stay accurate. For{" "}
            <strong className="font-medium text-content-secondary">Failed</strong> and{" "}
            <strong className="font-medium text-content-secondary">Withdrawn</strong>, always
            record a reason so managers can follow up.
          </p>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-content-subtle">
                Status
              </h3>
              <ul className="space-y-2.5">
                {INTERVIEW_STATUS_GUIDE.map(({ status, description }) => (
                  <li key={status} className="flex gap-2.5 text-sm">
                    <StatusBadge status={status} />
                    <span className="text-content-muted">{description}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-content-subtle">
                Outcome
              </h3>
              <ul className="space-y-2.5">
                {INTERVIEW_OUTCOME_GUIDE.map(({ outcome, description }) => (
                  <li key={outcome} className="flex gap-2.5 text-sm">
                    <OutcomeBadge outcome={outcome} />
                    <span className="text-content-muted">{description}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
