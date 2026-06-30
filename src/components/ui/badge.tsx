import { cn } from "@/lib/utils";

const toneMap: Record<string, string> = {
  default: "bg-surface-muted text-content-muted ring-1 ring-border",
  blue: "bg-primary-muted text-primary ring-1 ring-primary/20",
  green: "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-400",
  yellow: "bg-amber-500/10 text-amber-800 ring-1 ring-amber-500/20 dark:text-amber-300",
  red: "bg-red-500/10 text-red-700 ring-1 ring-red-500/20 dark:text-red-400",
  purple: "bg-violet-500/10 text-violet-700 ring-1 ring-violet-500/20 dark:text-violet-300",
};

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof toneMap;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): keyof typeof toneMap {
  const map: Record<string, keyof typeof toneMap> = {
    available: "green",
    submitted: "blue",
    recruiter_replied: "purple",
    interview_scheduled: "yellow",
    interview_done: "blue",
    won: "green",
    lost: "red",
    withdrawn: "default",
    scheduled: "yellow",
    completed: "green",
    cancelled: "default",
    no_show: "red",
    passed: "green",
    failed: "red",
    next_round: "purple",
    pending: "default",
    in_progress: "blue",
    active: "green",
    paused: "yellow",
    archived: "default",
    claimed: "purple",
    applied: "blue",
    expired: "red",
  };
  return map[status] ?? "default";
}

export function StatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, " ");
  return (
    <Badge tone={statusTone(status)} className="capitalize">
      {label}
    </Badge>
  );
}

const OUTCOME_LABELS: Record<string, string> = {
  pending: "Pending",
  passed: "Passed",
  failed: "Failed",
  next_round: "Next round",
  withdrawn: "Withdrawn",
};

export function OutcomeBadge({ outcome }: { outcome: string }) {
  const label = OUTCOME_LABELS[outcome] ?? outcome.replace(/_/g, " ");
  return <Badge tone={statusTone(outcome)}>{label}</Badge>;
}
