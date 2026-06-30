import { api } from "@/lib/api/client";
import type {
  InterviewAssignmentRow,
  ProfileAssignmentsResponse,
  TeamRosterResponse,
  TeamSummary,
} from "@/types/roster";

export function fetchTeams() {
  return api<TeamSummary[]>("/teams");
}

export function fetchRoster(teamId?: string | null) {
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  return api<TeamRosterResponse>(`/roster${query}`);
}

export function fetchProfileAssignments(teamId?: string | null) {
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  return api<ProfileAssignmentsResponse>(`/assignments/profiles${query}`);
}

export function createProfileAssignment(
  bidderId: string,
  candidateProfileId: string,
) {
  return api<{ ok: true }>("/assignments/profiles", {
    method: "POST",
    body: JSON.stringify({ bidderId, candidateProfileId }),
  });
}

export function deleteProfileAssignment(
  bidderId: string,
  candidateProfileId: string,
) {
  const params = new URLSearchParams({
    bidderId,
    candidateProfileId,
  });
  return api<{ ok: true }>(`/assignments/profiles?${params}`, {
    method: "DELETE",
  });
}

export function fetchInterviewAssignments(teamId?: string | null) {
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  return api<InterviewAssignmentRow[]>(`/assignments/interviews${query}`);
}

export function assignInterviewCaller(interviewId: string, callerId: string) {
  return api<{ ok: true }>(`/interviews/${interviewId}`, {
    method: "PATCH",
    body: JSON.stringify({ callerId }),
  });
}
