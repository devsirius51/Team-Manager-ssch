import { api } from "@/lib/api/client";
import type { DashboardDateRange } from "@/lib/dashboard/date-range";
import type { TeamApplicationFilters } from "@/lib/team-applications/utils";
import type { TeamApplicationsResponse } from "@/types/team-applications";

export function fetchTeamApplications(
  teamId: string | null,
  range: DashboardDateRange,
  filters: TeamApplicationFilters,
  customFrom?: string,
  customTo?: string,
) {
  const params = new URLSearchParams({ range, sort: filters.sort ?? "newest" });
  if (teamId) params.set("teamId", teamId);
  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters.bidderId && filters.bidderId !== "all") {
    params.set("bidderId", filters.bidderId);
  }
  if (filters.profileId && filters.profileId !== "all") {
    params.set("profileId", filters.profileId);
  }
  if (range === "custom") {
    if (customFrom) params.set("from", customFrom);
    if (customTo) params.set("to", customTo);
  }
  return api<TeamApplicationsResponse>(`/team-applications?${params}`);
}
