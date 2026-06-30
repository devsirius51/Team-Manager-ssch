import type { JobPoolStatusCounts, BidderAssignedProfile } from "@/types/dashboard";
import type { ReportingDateRange } from "@/lib/dashboard/date-range";

export interface ReportFunnelRow {
  stage: string;
  count: number;
}

export interface ReportProfileRow {
  profileName: string;
  title: string;
  bidders: string;
  applications: number;
  interviews: number;
  interviewRate: number;
  wins: number;
}

export interface ReportBidderRow {
  name: string;
  assignedProfiles: BidderAssignedProfile[];
  applications: number;
  jobPoolStatus: JobPoolStatusCounts;
  active: number;
  interviews: number;
  wins: number;
  interviewRate: number;
}

export interface ReportCallerRow {
  name: string;
  scheduled: number;
  completed: number;
  passRate: number;
  pendingOutcomes: number;
}

export interface ManagerReportData {
  periodLabel: string;
  summary: {
    applications: number;
    activeApplications: number;
    interviews: number;
    interviewRate: number;
    wins: number;
    lost: number;
  };
  funnel: ReportFunnelRow[];
  profiles: ReportProfileRow[];
  bidders: ReportBidderRow[];
  callers: ReportCallerRow[];
}

export interface InterviewIndexBidderOption {
  id: string;
  name: string;
}

export interface InterviewIndexBucket {
  key: string;
  label: string;
  dateLabel: string;
  applications: number;
  interviews: number;
  index: number;
}

export interface InterviewIndexReport {
  periodLabel: string;
  chartGranularity: "hour" | "day" | "week" | "month";
  selectedBidderId: "all" | string;
  selectedBidderName: string;
  teamIndex: number;
  teamApplications: number;
  teamInterviews: number;
  index: number;
  applications: number;
  interviews: number;
  chart: InterviewIndexBucket[];
  bidders: InterviewIndexBidderOption[];
}

export interface ManagerReportsResponse {
  report: ManagerReportData;
  interviewIndex: InterviewIndexReport;
}

export type BidderReportDateRange = ReportingDateRange;

export interface BidderReportJobRow {
  id: string;
  jobTitle: string;
  company: string;
  jobUrl: string;
  description: string;
  techStack: string[];
  occurredAt: string;
}

export interface BidderReportInterviewRow extends BidderReportJobRow {
  scheduledAt: string;
}

export interface BidderReportChartBucket {
  key: string;
  label: string;
  dateLabel: string;
  appliedJobs: number;
  interviewsScheduled: number;
  offeredJobs: number;
}

export interface BidderProfileReport {
  profileId: string;
  profileName: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  chartGranularity: "hour" | "day" | "week" | "month";
  counts: {
    appliedJobs: number;
    interviewsScheduled: number;
    offeredJobs: number;
  };
  chart: BidderReportChartBucket[];
  appliedJobs: BidderReportJobRow[];
  interviewsScheduled: BidderReportInterviewRow[];
  offeredJobs: BidderReportJobRow[];
}
