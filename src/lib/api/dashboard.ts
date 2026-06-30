import { api } from "@/lib/api/client";
import type { DashboardDateRange } from "@/lib/dashboard/date-range";
import type { ManagerDashboardMetrics } from "@/types/dashboard";

export function fetchManagerDashboard(
  teamId: string | null,
  range: DashboardDateRange,
  customFrom?: string,
  customTo?: string,
) {
  const params = new URLSearchParams({ range });
  if (teamId) params.set("teamId", teamId);
  if (range === "custom") {
    if (customFrom) params.set("from", customFrom);
    if (customTo) params.set("to", customTo);
  }
  return api<ManagerDashboardMetrics>(`/dashboard/manager?${params}`);
}
