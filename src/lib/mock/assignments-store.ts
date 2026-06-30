import { mockBidderProfileAssignments } from "@/lib/mock/bidder-profiles";
import { mockInterviews } from "@/lib/mock/data";
import { MOCK_USERS } from "@/lib/mock/users";
import { Interview } from "@/types";

const PROFILE_ASSIGNMENTS_KEY = "agency-profile-bidder-assignments";
const CALLER_ASSIGNMENTS_KEY = "agency-interview-caller-assignments";

export type ProfileAssignmentsMap = Record<string, string[]>;
export type CallerAssignmentsMap = Record<string, string>;

function loadProfileAssignments(): ProfileAssignmentsMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PROFILE_ASSIGNMENTS_KEY);
    return raw ? (JSON.parse(raw) as ProfileAssignmentsMap) : {};
  } catch {
    return {};
  }
}

function saveProfileAssignments(map: ProfileAssignmentsMap) {
  localStorage.setItem(PROFILE_ASSIGNMENTS_KEY, JSON.stringify(map));
}

function loadCallerAssignments(): CallerAssignmentsMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CALLER_ASSIGNMENTS_KEY);
    return raw ? (JSON.parse(raw) as CallerAssignmentsMap) : {};
  } catch {
    return {};
  }
}

function saveCallerAssignments(map: CallerAssignmentsMap) {
  localStorage.setItem(CALLER_ASSIGNMENTS_KEY, JSON.stringify(map));
}

export function getMergedProfileAssignments(): ProfileAssignmentsMap {
  const overrides = loadProfileAssignments();
  const merged: ProfileAssignmentsMap = { ...mockBidderProfileAssignments };

  for (const [bidderId, profileIds] of Object.entries(overrides)) {
    merged[bidderId] = profileIds;
  }

  return merged;
}

export function setBidderProfileAssignments(
  bidderId: string,
  profileIds: string[],
) {
  const overrides = loadProfileAssignments();
  overrides[bidderId] = profileIds;
  saveProfileAssignments(overrides);
}

export function getMergedInterviews(): Interview[] {
  const callerOverrides = loadCallerAssignments();
  return mockInterviews.map((interview) => {
    const callerId = callerOverrides[interview.id];
    if (!callerId) return interview;

    const caller = MOCK_USERS.find((u) => u.id === callerId);
    if (!caller) return interview;

    return {
      ...interview,
      callerId: caller.id,
      callerName: `${caller.firstName} ${caller.lastName}`,
    };
  });
}

export function assignCallerToInterview(interviewId: string, callerId: string) {
  const overrides = loadCallerAssignments();
  overrides[interviewId] = callerId;
  saveCallerAssignments(overrides);
}

export function clearCallerAssignment(interviewId: string) {
  const overrides = loadCallerAssignments();
  delete overrides[interviewId];
  saveCallerAssignments(overrides);
}

export function getCallerAssignmentOverrides(): CallerAssignmentsMap {
  return loadCallerAssignments();
}
