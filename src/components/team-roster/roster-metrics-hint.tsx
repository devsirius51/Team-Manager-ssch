const METRICS_HINT_CLASS =
  "border-b border-border-muted bg-surface-muted/40 px-5 py-3";

export function RosterMetricsHint({
  items,
}: {
  items: { term: string; description: string }[];
}) {
  return (
    <div className={METRICS_HINT_CLASS}>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ term, description }) => (
          <div key={term}>
            <dt className="text-xs font-medium text-content-secondary">{term}</dt>
            <dd className="mt-0.5 text-xs leading-snug text-content-muted">
              {description}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const PROFILE_ROSTER_METRICS = [
  {
    term: "Active apps",
    description:
      "Applications still in the pipeline for this profile — not yet won, lost, or withdrawn.",
  },
  {
    term: "Wins",
    description:
      "Applications that reached an offer (status Won) using this profile.",
  },
  {
    term: "Status",
    description:
      "Whether the profile is available for new applies (Active) or temporarily paused.",
  },
] as const;

export const BIDDER_ROSTER_METRICS = [
  {
    term: "Active apps",
    description:
      "Open applications this bidder submitted that are still in progress.",
  },
  {
    term: "Total apps",
    description:
      "All applications this bidder has submitted, including closed ones.",
  },
  {
    term: "Profiles",
    description:
      "Bench profiles this bidder is allowed to apply with in the job pool.",
  },
] as const;

export const CALLER_ROSTER_METRICS = [
  {
    term: "Scheduled",
    description: "Interviews on the calendar that have not happened yet.",
  },
  {
    term: "Pending outcomes",
    description:
      "Completed calls where the caller has not recorded pass, fail, or withdrawn yet.",
  },
  {
    term: "Completed",
    description: "Interviews that took place (regardless of outcome).",
  },
  {
    term: "Pass rate",
    description:
      "Passed or next-round outcomes divided by all completed interviews.",
  },
] as const;
