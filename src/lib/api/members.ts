import { api } from "@/lib/api/client";
import { User, UserRole, UserStatus, BidderType } from "@/types";
import type { BidderMemberInput, CallerMemberInput } from "@/types";

export interface CreateMemberPayload {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  teamId?: string | null;
  caller?: CallerMemberInput;
  bidder?: BidderMemberInput;
}

export function fetchMembers() {
  return api<User[]>("/members");
}

export function createMember(payload: CreateMemberPayload) {
  return api<{ member: User; temporaryPassword: string }>("/members", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateMemberStatus(memberId: string, status: UserStatus) {
  return api<User>(`/members/${memberId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function updateMemberBidderSettings(
  memberId: string,
  bidder: BidderMemberInput,
) {
  return api<User>(`/members/${memberId}`, {
    method: "PATCH",
    body: JSON.stringify({ bidder }),
  });
}

export function deleteMember(memberId: string) {
  return api<{ ok: true }>(`/members/${memberId}`, {
    method: "DELETE",
  });
}
