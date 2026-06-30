import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";
import { cn } from "@/lib/utils";

export const PROFILE_STATUS_PILL: Record<
  ProfileApplyStatus,
  { label: string; className: string; selectClassName: string }
> = {
  applied: {
    label: "Applied",
    className:
      "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60",
    selectClassName:
      "border-emerald-300/80 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  },
  could_not_apply: {
    label: "Blocked",
    className:
      "bg-amber-100 text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-800/60",
    selectClassName:
      "border-amber-300/80 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  },
  not_explored: {
    label: "New",
    className:
      "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:ring-slate-700/60",
    selectClassName:
      "border-slate-300/80 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200",
  },
};

export function getJobPoolRowClassName(options: {
  applyStatus: ProfileApplyStatus | null;
  hasProfileFilter: boolean;
  teamFlagged: boolean;
  opened: boolean;
}): string {
  const { applyStatus, hasProfileFilter, teamFlagged, opened } = options;

  let statusClass = "border-l-2 border-l-transparent";

  if (hasProfileFilter && applyStatus) {
    switch (applyStatus) {
      case "applied":
        statusClass =
          "border-l-emerald-500 bg-emerald-50/75 hover:bg-emerald-50 dark:border-l-emerald-400 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/40";
        break;
      case "could_not_apply":
        statusClass =
          "border-l-amber-500 bg-amber-50/75 hover:bg-amber-50 dark:border-l-amber-400 dark:bg-amber-950/30 dark:hover:bg-amber-950/40";
        break;
      case "not_explored":
        statusClass =
          "border-l-slate-300 bg-slate-50/60 hover:bg-slate-50 dark:border-l-slate-600 dark:bg-slate-900/25 dark:hover:bg-slate-900/35";
        break;
    }
  } else if (teamFlagged) {
    statusClass =
      "border-l-amber-400 bg-amber-50/50 hover:bg-amber-50/70 dark:border-l-amber-500 dark:bg-amber-950/20 dark:hover:bg-amber-950/30";
  }

  return cn(
    statusClass,
    opened &&
      "ring-1 ring-inset ring-primary/35 bg-primary-muted/30 dark:bg-primary-muted/20",
  );
}

export const POOL_STATUS_COLUMN_CLASS = "w-[7.75rem] max-w-[7.75rem]";

export const POOL_COMPACT_SELECT =
  "w-full max-w-full rounded-md border px-1.5 py-1 text-[11px] leading-tight shadow-sm";
