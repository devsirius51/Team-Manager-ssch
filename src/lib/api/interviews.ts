import { api } from "@/lib/api/client";
import type { DashboardDateRange } from "@/lib/dashboard/date-range";
import type {
  InterviewListSort,
  InterviewListViewFilter,
  InterviewsListResponse,
} from "@/types/interviews-list";
import type {
  CreateScheduledInterviewInput,
  ScheduledInterviewRecord,
} from "@/types/scheduled-interviews";

export function fetchInterviews(
  teamId: string | null,
  range: DashboardDateRange,
  options: {
    viewFilter?: InterviewListViewFilter;
    sort?: InterviewListSort;
    customFrom?: string;
    customTo?: string;
  } = {},
) {
  const params = new URLSearchParams({
    range,
    filter: options.viewFilter ?? "all",
    sort: options.sort ?? "newest",
  });
  if (teamId) params.set("teamId", teamId);
  if (range === "custom") {
    if (options.customFrom) params.set("from", options.customFrom);
    if (options.customTo) params.set("to", options.customTo);
  }
  return api<InterviewsListResponse>(`/interviews?${params}`);
}

export function createScheduledInterview(input: CreateScheduledInterviewInput) {
  return api<{ interview: ScheduledInterviewRecord }>("/interviews", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
