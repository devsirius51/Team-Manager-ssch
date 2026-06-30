"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReportingDateRange } from "@/lib/dashboard/date-range";
import {
  readReportingDateRangeFromUrl,
  reportingDateRangeMatchesUrl,
  writeReportingDateRangeToUrl,
} from "@/lib/dashboard/reporting-date-range-url";

export function useReportingDateRangeUrl(defaultRange: ReportingDateRange) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initial = readReportingDateRangeFromUrl(searchParams, defaultRange);
  const [dateRange, setDateRangeState] = useState(initial.dateRange);
  const [customFrom, setCustomFromState] = useState(initial.customFrom);
  const [customTo, setCustomToState] = useState(initial.customTo);

  const urlState = useMemo(
    () => ({ dateRange, customFrom, customTo }),
    [dateRange, customFrom, customTo],
  );

  useEffect(() => {
    const fromUrl = readReportingDateRangeFromUrl(searchParams, defaultRange);
    setDateRangeState((current) =>
      current === fromUrl.dateRange ? current : fromUrl.dateRange,
    );
    setCustomFromState((current) =>
      current === fromUrl.customFrom ? current : fromUrl.customFrom,
    );
    setCustomToState((current) =>
      current === fromUrl.customTo ? current : fromUrl.customTo,
    );
  }, [searchParams, defaultRange]);

  useEffect(() => {
    if (reportingDateRangeMatchesUrl(urlState, defaultRange, searchParams)) {
      return;
    }

    const href = writeReportingDateRangeToUrl(
      pathname,
      urlState,
      defaultRange,
      new URLSearchParams(searchParams.toString()),
    );
    router.replace(href, { scroll: false });
  }, [urlState, defaultRange, pathname, router, searchParams]);

  const setDateRange = useCallback((range: ReportingDateRange) => {
    setDateRangeState(range);
  }, []);

  const setCustomFrom = useCallback((value: string) => {
    setCustomFromState(value);
  }, []);

  const setCustomTo = useCallback((value: string) => {
    setCustomToState(value);
  }, []);

  return {
    dateRange,
    setDateRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
  };
}
