import type { ReadonlyURLSearchParams } from "next/navigation";
import {
  getDefaultReportingCustomFrom,
  getDefaultReportingCustomTo,
  isReportingDateRange,
  type ReportingDateRange,
} from "@/lib/dashboard/date-range";

export interface ReportingDateRangeUrlState {
  dateRange: ReportingDateRange;
  customFrom: string;
  customTo: string;
}

export function readReportingDateRangeFromUrl(
  searchParams: Pick<URLSearchParams, "get"> | ReadonlyURLSearchParams,
  defaultRange: ReportingDateRange,
): ReportingDateRangeUrlState {
  const rangeParam = searchParams.get("range")?.trim();
  const dateRange =
    rangeParam && isReportingDateRange(rangeParam) ? rangeParam : defaultRange;

  return {
    dateRange,
    customFrom:
      searchParams.get("from")?.trim() || getDefaultReportingCustomFrom(),
    customTo: searchParams.get("to")?.trim() || getDefaultReportingCustomTo(),
  };
}

export function writeReportingDateRangeToUrl(
  pathname: string,
  state: ReportingDateRangeUrlState,
  defaultRange: ReportingDateRange,
  existing: URLSearchParams,
): string {
  const params = new URLSearchParams(existing.toString());

  if (state.dateRange !== defaultRange) {
    params.set("range", state.dateRange);
  } else {
    params.delete("range");
  }

  if (state.dateRange === "custom") {
    params.set("from", state.customFrom);
    params.set("to", state.customTo);
  } else {
    params.delete("from");
    params.delete("to");
  }

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function reportingDateRangeMatchesUrl(
  state: ReportingDateRangeUrlState,
  defaultRange: ReportingDateRange,
  searchParams: Pick<URLSearchParams, "get">,
): boolean {
  const fromUrl = readReportingDateRangeFromUrl(searchParams, defaultRange);
  return (
    state.dateRange === fromUrl.dateRange &&
    (state.dateRange !== "custom" ||
      (state.customFrom === fromUrl.customFrom &&
        state.customTo === fromUrl.customTo))
  );
}
