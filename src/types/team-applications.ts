import type { ApplicationResume, ApplicationStatus } from "@/types";

export interface TeamApplicationInterviewSummary {
  callerName: string;
  scheduledAt: string;
  timezone: string;
}

export interface TeamApplicationRow {
  id: string;
  jobId: string;
  jobUrl: string;
  profileId: string;
  bidderId: string;
  bidderName: string;
  status: ApplicationStatus;
  jobTitle: string;
  company: string;
  profileName: string;
  resumeUsed?: ApplicationResume;
  submittedAt: string;
  updatedAt: string;
  offeredAt?: string;
  primaryInterview?: TeamApplicationInterviewSummary;
}

export interface TeamApplicationBidderOption {
  id: string;
  name: string;
}

export interface TeamApplicationProfileOption {
  id: string;
  displayName: string;
}

export interface TeamApplicationsSummary {
  total: number;
  active: number;
  interviewStage: number;
  wins: number;
  lost: number;
}

export interface TeamApplicationsResponse {
  applications: TeamApplicationRow[];
  summary: TeamApplicationsSummary;
  bidders: TeamApplicationBidderOption[];
  profiles: TeamApplicationProfileOption[];
  periodLabel: string;
}
