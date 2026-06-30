import type { Interview } from "@/types";

export type InterviewListViewFilter = "all" | "needs-action";
export type InterviewListSort = "newest" | "oldest";

export interface InterviewListItem extends Interview {
  jobId: string;
  jobUrl: string;
}

export interface InterviewsListResponse {
  interviews: InterviewListItem[];
  periodLabel: string;
}
