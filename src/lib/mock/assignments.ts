import { mockApplications } from "@/lib/mock/data";
import {
  assignCallerToInterview,
  getMergedInterviews,
  getMergedProfileAssignments,
  setBidderProfileAssignments,
} from "@/lib/mock/assignments-store";
import { mockProfiles } from "@/lib/mock/data";
import { getTeamBidders, getTeamCallers } from "@/lib/mock/team-roster";
import { MOCK_USERS } from "@/lib/mock/users";
import { ApplicationStatus, InterviewStatus, ProfileStatus } from "@/types";

export function getAssignmentBidders(teamId: string | null = null) {
  return getTeamBidders(teamId).map((bidder) => ({
    id: bidder.id,
    name: `${bidder.firstName} ${bidder.lastName}`,
    email: bidder.email,
  }));
}

export function getAssignmentCallers(teamId: string | null = null) {
  return getTeamCallers(teamId).map((caller) => ({
    id: caller.id,
    name: `${caller.firstName} ${caller.lastName}`,
    email: caller.email,
  }));
}

export function getAssignableProfiles() {
  return mockProfiles.filter((p) => p.status === ProfileStatus.ACTIVE);
}

export function getProfileAssignmentRows(teamId: string | null = null) {
  const bidders = getAssignmentBidders(teamId);
  const assignments = getMergedProfileAssignments();

  return bidders.map((bidder) => ({
    bidder,
    assignedProfileIds: assignments[bidder.id] ?? [],
  }));
}

export function addProfileToBidder(bidderId: string, profileId: string): boolean {
  const assignments = getMergedProfileAssignments();
  const current = assignments[bidderId] ?? [];
  if (current.includes(profileId)) return false;

  setBidderProfileAssignments(bidderId, [...current, profileId]);
  return true;
}

export function removeProfileFromBidder(bidderId: string, profileId: string) {
  const assignments = getMergedProfileAssignments();
  const current = assignments[bidderId] ?? [];
  setBidderProfileAssignments(
    bidderId,
    current.filter((id) => id !== profileId),
  );
}

export function toggleProfileForBidder(
  bidderId: string,
  profileId: string,
  enabled: boolean,
) {
  const assignments = getMergedProfileAssignments();
  const current = new Set(assignments[bidderId] ?? []);

  if (enabled) {
    current.add(profileId);
  } else {
    current.delete(profileId);
  }

  setBidderProfileAssignments(bidderId, Array.from(current));
}

export function getScheduledInterviewAssignments(teamId: string | null = null) {
  const callers = getAssignmentCallers(teamId);
  const interviews = getMergedInterviews().filter(
    (i) => i.status === InterviewStatus.SCHEDULED,
  );

  return interviews.map((interview) => {
    const app = mockApplications.find((a) => a.id === interview.applicationId);
    const hasCaller = Boolean(interview.callerId && interview.callerName);

    return {
      interview,
      application: app,
      callers,
      hasCaller,
    };
  });
}

export function saveInterviewCallerAssignment(
  interviewId: string,
  callerId: string,
) {
  assignCallerToInterview(interviewId, callerId);
}

export function getCallerName(callerId: string): string {
  const user = MOCK_USERS.find((u) => u.id === callerId);
  return user ? `${user.firstName} ${user.lastName}` : "Unknown caller";
}

export function countUnassignedScheduledInterviews(
  teamId: string | null = null,
): number {
  return getScheduledInterviewAssignments(teamId).filter((row) => !row.hasCaller)
    .length;
}

export function getApplicationsNeedingCaller(teamId: string | null = null) {
  const scheduledAppIds = new Set(
    getMergedInterviews()
      .filter((i) => i.status === InterviewStatus.SCHEDULED)
      .map((i) => i.applicationId),
  );

  return mockApplications.filter((app) => {
    if (app.status !== ApplicationStatus.RECRUITER_REPLIED) return false;
    if (scheduledAppIds.has(app.id)) return false;
    const bidder = MOCK_USERS.find((u) => u.id === app.bidderId);
    return !teamId || bidder?.teamId === teamId;
  });
}
