import { Profile } from "@/types";
import { mockProfiles } from "@/lib/mock/data";
import { getMergedProfileAssignments } from "@/lib/mock/assignments-store";

/** Default seed — overridden by manager edits in assignments store */
export const mockBidderProfileAssignments: Record<string, string[]> = {
  "u-bidder-1": ["p-1", "p-2"],
  "u-bidder-2": ["p-1"],
};

export function getBidderProfileAssignmentsMap(): Record<string, string[]> {
  if (typeof window === "undefined") return mockBidderProfileAssignments;
  return getMergedProfileAssignments();
}

export function getProfilesForBidder(bidderId: string): Profile[] {
  const map = getBidderProfileAssignmentsMap();
  const ids = map[bidderId] ?? [];
  return mockProfiles.filter((p) => ids.includes(p.id));
}

export function getProfileById(profileId: string): Profile | undefined {
  return mockProfiles.find((p) => p.id === profileId);
}
