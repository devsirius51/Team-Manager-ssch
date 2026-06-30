import { ProfileStatus, UserRole } from "@/types";

export interface TeamSummary {
  id: string;
  name: string;
  managerId: string | null;
  memberCount: number;
}

export interface ProfileRosterRow {
  id: string;
  displayName: string;
  providerName: string;
  title: string;
  status: ProfileStatus;
  activeApplications: number;
  wins: number;
  assignedBidderIds: string[];
}

export interface BidderRosterRow {
  id: string;
  name: string;
  email: string;
  teamName: string;
  profiles: string[];
  totalApplications: number;
  activeApplications: number;
}

export interface CallerRosterRow {
  id: string;
  name: string;
  email: string;
  teamName: string;
  scheduledInterviews: number;
  pendingOutcomes: number;
  completedInterviews: number;
  passRate: number;
}

export interface TeamRosterResponse {
  profiles: ProfileRosterRow[];
  bidders: BidderRosterRow[];
  callers: CallerRosterRow[];
}

export interface AssignableProfile {
  id: string;
  displayName: string;
  title: string;
  status: ProfileStatus;
}

export interface ProfileAssignmentBidder {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  assignedProfileIds: string[];
}

export interface ProfileAssignmentsResponse {
  profiles: AssignableProfile[];
  bidders: ProfileAssignmentBidder[];
}

export interface InterviewAssignmentRow {
  interview: {
    id: string;
    applicationId: string;
    callerId: string | null;
    callerName: string | null;
    jobTitle: string;
    company: string;
    profileName: string;
    scheduledAt: string;
    timezone: string;
    status: string;
  };
  application: {
    id: string;
    bidderId: string;
    bidderName: string;
  } | null;
  callers: { id: string; name: string; email: string }[];
  hasCaller: boolean;
}
