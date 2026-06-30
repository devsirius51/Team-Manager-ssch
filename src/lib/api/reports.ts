import { api } from "@/lib/api/client";
import type { DashboardDateRange } from "@/lib/dashboard/date-range";
import type {
  BidderProfileReport,
  BidderReportDateRange,
  ManagerReportsResponse,
} from "@/types/reports";

export function fetchManagerReports(
  teamId: string | null,
  range: DashboardDateRange,
  options: {
    customFrom?: string;
    customTo?: string;
    bidderId?: string;
  } = {},
) {
  const params = new URLSearchParams({ range });
  if (teamId) params.set("teamId", teamId);
  if (options.bidderId && options.bidderId !== "all") {
    params.set("bidderId", options.bidderId);
  }
  if (range === "custom") {
    if (options.customFrom) params.set("from", options.customFrom);
    if (options.customTo) params.set("to", options.customTo);
  }
  return api<ManagerReportsResponse>(`/reports?${params}`);
}

export function fetchBidderProfileReport(
  profileId: string,
  range: BidderReportDateRange,
  options: { customFrom?: string; customTo?: string } = {},
) {
  const params = new URLSearchParams({
    range,
    profileId,
  });
  if (range === "custom") {
    if (options.customFrom) params.set("from", options.customFrom);
    if (options.customTo) params.set("to", options.customTo);
  }
  return api<BidderProfileReport>(`/reports/bidder?${params}`);
}
