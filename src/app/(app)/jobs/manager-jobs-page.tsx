"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { ManagerJobPool } from "@/app/(app)/jobs/manager-job-pool";
import { JobApplicatorView } from "@/app/(app)/jobs/job-applicator-view";
import { PageHeader } from "@/components/ui/page-header";
import {
  readManagerJobsTab,
  writeManagerJobsTab,
  type ManagerJobsTab,
} from "@/modules/job-links/job-pool-url-filters";

export function ManagerJobsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = readManagerJobsTab(searchParams);

  function selectTab(next: ManagerJobsTab) {
    if (next === tab) return;
    const params = new URLSearchParams(searchParams.toString());
    writeManagerJobsTab(params, next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <>
      <PageHeader
        title="Jobs"
        description="Manage the shared job pool or apply to jobs with your assigned bench profiles."
      />

      <div className="mb-6 flex gap-1 rounded-lg border border-border bg-surface-muted/40 p-1">
        {(
          [
            { id: "pool" as const, label: "Job pool" },
            { id: "apply" as const, label: "Apply to jobs" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectTab(item.id)}
            className={cn(
              "rounded-md px-4 py-2 text-sm font-medium transition-colors",
              tab === item.id
                ? "bg-surface-elevated text-content shadow-sm"
                : "text-content-muted hover:text-content",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "pool" ? (
        <ManagerJobPool embedded />
      ) : (
        <JobApplicatorView embedded />
      )}
    </>
  );
}
