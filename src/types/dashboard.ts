export interface ProfilePerformanceRow {
  profileId: string;
  profileName: string;
  title: string;
  assignedBidders: string[];
  appliedCount: number;
  scheduledInterviews: number;
  interviewRate: number;
}

export interface BidderAssignedProfile {
  profileId: string;
  profileName: string;
  title: string;
}

export interface BidderPerformanceRow {
  bidderId: string;
  name: string;
  assignedProfiles: BidderAssignedProfile[];
  /** Profile×job submissions logged by this bidder in the period */
  applications: number;
  /** Distinct job postings they applied to */
  uniqueJobs: number;
  /** Job×profile activity counts for this bidder in the selected period */
  jobPoolStatus: JobPoolStatusCounts;
  active: number;
  interviews: number;
  wins: number;
  interviewRate: number;
}

export interface CallerPerformanceRow {
  callerId: string;
  name: string;
  scheduled: number;
  completed: number;
  passRate: number;
  pendingOutcomes: number;
}

export interface JobPoolStatusCounts {
  /** Total job×profile actions in the period */
  all: number;
  applied: number;
  not_explored: number;
  could_not_apply: number;
}

export interface ManagerDashboardMetrics {
  periodLabel: string;
  /** Profile×job application rows submitted in the period */
  appliedCount: number;
  /** Distinct job postings with at least one submission in the period */
  uniqueJobsApplied: number;
  scheduledInterviews: number;
  interviewRate: number;
  activeProfiles: number;
  activeBidders: number;
  pipelineCounts: Record<string, number>;
  profilePerformance: ProfilePerformanceRow[];
  bidderPerformance: BidderPerformanceRow[];
  callerPerformance: CallerPerformanceRow[];
  needsCaller: number;
  pendingOutcomes: number;
}
