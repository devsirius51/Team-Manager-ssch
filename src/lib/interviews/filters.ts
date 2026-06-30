import { Interview, InterviewOutcome } from "@/types";

export type InterviewViewFilter = "all" | "needs-action";

export function interviewNeedsAction(interview: Interview): boolean {
  return (
    interview.outcome === InterviewOutcome.PENDING ||
    interview.outcome === InterviewOutcome.NEXT_ROUND
  );
}
