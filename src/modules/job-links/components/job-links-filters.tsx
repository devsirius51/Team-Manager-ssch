"use client";

import { useState } from "react";
import { JobLinkFilters } from "@/modules/job-links/types";
import {
  POSTED_DATE_PRESET_GROUPS,
  POSTED_DATE_PRESET_LABELS,
  PostedDatePreset,
  defaultPostedRangeFrom,
  defaultPostedRangeTo,
  postedDateFilterLabel,
  todayPostedDateKey,
} from "@/modules/job-links/date-filter";
import { REPORTING_TIMEZONE_LABEL } from "@/lib/reporting/timezone";
import { canEditAppliedStatus } from "@/modules/job-links/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
import { JobSourceType, JobStatus, Profile } from "@/types";
import { cn } from "@/lib/utils";
import { Calendar, Search, Tag, UserSquare2 } from "lucide-react";

export interface PoolFilterCounts {
  all: number;
  eligible: number;
  skipped: number;
}

export interface ProfileFilterCounts {
  all: number;
  applied: number;
  not_explored: number;
  could_not_apply: number;
}

interface JobLinksFiltersProps {
  filters: JobLinkFilters;
  onChange: (next: JobLinkFilters) => void;
  poolCounts: PoolFilterCounts;
  profileCounts?: ProfileFilterCounts;
  profiles?: Profile[];
  skills?: string[];
  /** Hide source/status dropdowns (bidder job pool) */
  hideSourceStatusFilters?: boolean;
  /** Show my links / team links filter (external bidders) */
  showLinkSourceFilter?: boolean;
}

const poolTabs: {
  value: JobLinkFilters["eligibility"];
  label: string;
  key: keyof PoolFilterCounts;
  description: string;
}[] = [
  { value: "all", label: "All jobs", key: "all", description: "Every scraped job" },
  {
    value: "eligible",
    label: "Eligible",
    key: "eligible",
    description: "At least one profile marked eligible",
  },
  {
    value: "skipped",
    label: "Skipped",
    key: "skipped",
    description: "No profile marked eligible",
  },
];

const profileTabs: {
  value: JobLinkFilters["eligibility"];
  label: string;
  key: keyof ProfileFilterCounts;
  description: string;
}[] = [
  { value: "all", label: "All jobs", key: "all", description: "Every job for this profile" },
  {
    value: "applied",
    label: "Applied",
    key: "applied",
    description: "Marked as applied for this profile",
  },
  {
    value: "not_explored",
    label: "Not explored",
    key: "not_explored",
    description: "Not yet applied or marked as couldn't apply",
  },
  {
    value: "could_not_apply",
    label: "Couldn't apply",
    key: "could_not_apply",
    description: "Tried to apply but blocked or failed",
  },
];

const linkSourceTabs: {
  value: NonNullable<JobLinkFilters["linkSource"]>;
  label: string;
  description: string;
}[] = [
  { value: "all", label: "All links", description: "Your links and team-added links" },
  { value: "mine", label: "My links", description: "Links you added" },
  { value: "team", label: "Team links", description: "Added by manager or admin" },
];

const quickPostedPresets: PostedDatePreset[] = [
  "all",
  "last_6_hours",
  "last_24_hours",
  "today",
  "yesterday",
];

function normalizeEligibilityForProfileSwitch(
  nextProfileId: string | "all",
  eligibility: JobLinkFilters["eligibility"],
): JobLinkFilters["eligibility"] {
  if (nextProfileId === "all") {
    if (
      eligibility === "applied" ||
      eligibility === "not_explored" ||
      eligibility === "could_not_apply" ||
      eligibility === "not_applied"
    ) {
      return "all";
    }
    return eligibility ?? "all";
  }
  if (eligibility === "eligible" || eligibility === "skipped") {
    return "all";
  }
  return eligibility ?? "all";
}

export function JobLinksFilters({
  filters,
  onChange,
  poolCounts,
  profileCounts,
  profiles = [],
  skills = [],
  hideSourceStatusFilters = false,
  showLinkSourceFilter = false,
}: JobLinksFiltersProps) {
  const { user } = useAuth();
  const bidderWorkflow = user != null && canEditAppliedStatus(user.role);
  const profileStatusView =
    user != null && (bidderWorkflow || isManagerLike(user.role));
  const datePreset = filters.postedDatePreset ?? "all";
  const showDayPicker = datePreset === "custom";
  const showRangePicker = datePreset === "custom_range";
  const [postedExpanded, setPostedExpanded] = useState(false);
  const profileId = filters.profileId ?? "all";
  const profileView = profileId !== "all";
  const tabs = profileView && profileStatusView ? profileTabs : poolTabs;
  const counts =
    profileView && profileStatusView && profileCounts ? profileCounts : poolCounts;

  return (
    <div className="mb-4 space-y-3">
      {profiles.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-content">
              <UserSquare2 className="h-4 w-4 text-primary" />
              Working as
            </div>
            <p className="mt-1 text-sm text-content-muted">
              {profileView
                ? bidderWorkflow
                ? "Set application status and skip reasons for this profile."
                : "View application status and skip reasons for this profile."
                : bidderWorkflow
                  ? "Overview of all profiles — switch to one profile to mark status / skipped."
                  : "Overview of all profiles — applicants mark eligibility and application status."}
            </p>
          </div>
          <select
            value={profileId}
            onChange={(e) => {
              const nextProfileId = e.target.value as JobLinkFilters["profileId"];
              onChange({
                ...filters,
                profileId: nextProfileId,
                eligibility: normalizeEligibilityForProfileSwitch(
                  nextProfileId ?? "all",
                  filters.eligibility,
                ),
              });
            }}
            className="field-select min-w-[200px] text-sm font-medium"
          >
            <option value="all">All profiles</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName}
              </option>
            ))}
          </select>
        </div>
      )}

      {showLinkSourceFilter && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm">
          <div>
            <p className="text-sm font-semibold text-content">Link source</p>
            <p className="mt-0.5 text-sm text-content-muted">
              Filter between links you added and links from your manager or admin.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {linkSourceTabs.map((tab) => {
              const active = (filters.linkSource ?? "all") === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  title={tab.description}
                  onClick={() =>
                    onChange({
                      ...filters,
                      linkSource: tab.value,
                    })
                  }
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-surface text-content-secondary hover:bg-surface-muted",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="alert-info rounded-lg px-3 py-2 text-sm">
        <strong>Agency policy:</strong> We only apply to <strong>remote</strong> jobs.
        {profileView
          ? bidderWorkflow
            ? " Mark each job as eligible or skipped — the system does not auto-decide."
            : " Skip reasons and eligibility are set by applicants for each profile."
          : " Green = marked eligible · blue = applied · amber = couldn't apply · grey = skipped or not reviewed."}
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = (filters.eligibility ?? "all") === tab.value;
          const count = counts[tab.key as keyof typeof counts];
          return (
            <button
              key={tab.value}
              type="button"
              title={tab.description}
              onClick={() =>
                onChange({ ...filters, eligibility: tab.value, workMode: "all" })
              }
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-white shadow-sm"
                  : "bg-surface-elevated text-content-muted ring-1 ring-border hover:bg-surface-muted",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "ml-2 rounded-full px-2 py-0.5 text-xs",
                  active ? "bg-primary/80 text-white" : "bg-surface-muted text-content-muted",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {skills.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-content">
              <Tag className="h-4 w-4 text-primary" />
              Skill
            </div>
            <p className="mt-1 text-sm text-content-muted">
              Show only jobs tagged for a specific skill or tech stack.
            </p>
          </div>
          <select
            value={filters.skill ?? "all"}
            onChange={(event) =>
              onChange({
                ...filters,
                skill: event.target.value as JobLinkFilters["skill"],
              })
            }
            className="field-select min-w-[200px] text-sm font-medium"
          >
            <option value="all">All skills</option>
            {skills.map((skill) => (
              <option key={skill} value={skill}>
                {skill}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="space-y-3 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-content-secondary">
              <Calendar className="h-4 w-4 text-content-subtle" />
              Posted time
              <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-normal text-content-muted">
                {REPORTING_TIMEZONE_LABEL}
              </span>
            </div>
            <p className="mt-1 text-xs text-content-muted">
              {postedDateFilterLabel(filters)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPostedExpanded((value) => !value)}
            className="text-xs font-medium text-primary hover:underline"
          >
            {postedExpanded ? "Hide filters" : "More filters"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickPostedPresets.map((preset) => {
            const active = datePreset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  onChange({
                    ...filters,
                    postedDatePreset: preset,
                    postedOn: undefined,
                    postedFrom: undefined,
                    postedTo: undefined,
                  })
                }
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "bg-surface-muted text-content-muted ring-1 ring-border hover:text-content",
                )}
              >
                {POSTED_DATE_PRESET_LABELS[preset]}
              </button>
            );
          })}
        </div>

        {postedExpanded ? (
          <div className="space-y-3 border-t border-border pt-3">
            {POSTED_DATE_PRESET_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-content-muted">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.presets.map((preset) => {
                    const active = datePreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            postedDatePreset: preset,
                            postedOn:
                              preset === "custom"
                                ? filters.postedOn ?? todayPostedDateKey()
                                : undefined,
                            postedFrom:
                              preset === "custom_range"
                                ? filters.postedFrom ?? defaultPostedRangeFrom()
                                : undefined,
                            postedTo:
                              preset === "custom_range"
                                ? filters.postedTo ?? defaultPostedRangeTo()
                                : undefined,
                          })
                        }
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                          active
                            ? "bg-primary text-white shadow-sm"
                            : "bg-surface-muted text-content-muted ring-1 ring-border hover:text-content",
                        )}
                      >
                        {POSTED_DATE_PRESET_LABELS[preset]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {showDayPicker ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <label className="text-sm text-content-muted">Day:</label>
            <input
              type="date"
              value={filters.postedOn ?? todayPostedDateKey()}
              onChange={(e) =>
                onChange({
                  ...filters,
                  postedDatePreset: "custom",
                  postedOn: e.target.value,
                })
              }
              className="field-select"
            />
          </div>
        ) : null}

        {showRangePicker ? (
          <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm text-content-muted">From</label>
              <input
                type="datetime-local"
                value={filters.postedFrom ?? defaultPostedRangeFrom()}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    postedDatePreset: "custom_range",
                    postedFrom: e.target.value,
                  })
                }
                className="field-select"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm text-content-muted">To</label>
              <input
                type="datetime-local"
                value={filters.postedTo ?? defaultPostedRangeTo()}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    postedDatePreset: "custom_range",
                    postedTo: e.target.value,
                  })
                }
                className="field-select"
              />
            </div>
            <p className="w-full text-xs text-content-muted">
              Times are interpreted in {REPORTING_TIMEZONE_LABEL}.
            </p>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-elevated p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-content-subtle" />
          <input
            type="search"
            placeholder="Search role, company, tech stack..."
            value={filters.search ?? ""}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="w-full rounded-lg border border-border bg-surface-elevated py-2 pl-9 pr-3 text-sm text-content outline-none ring-primary focus:ring-2"
          />
        </div>

        <select
          value={filters.sortOrder ?? "newest"}
          onChange={(e) =>
            onChange({
              ...filters,
              sortOrder: e.target.value as JobLinkFilters["sortOrder"],
            })
          }
          className="field-select min-w-[140px]"
          title="Sort order"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>

        {!hideSourceStatusFilters ? (
          <>
            <select
              value={filters.sourceType ?? "all"}
              onChange={(e) =>
                onChange({
                  ...filters,
                  sourceType: e.target.value as JobSourceType | "all",
                })
              }
              className="field-select"
            >
              <option value="all">All sources</option>
              <option value={JobSourceType.LINKEDIN}>LinkedIn</option>
              <option value={JobSourceType.JOBLIGHT}>Joblight</option>
              <option value={JobSourceType.MANUAL}>Manual</option>
            </select>

            <select
              value={filters.status ?? "all"}
              onChange={(e) =>
                onChange({
                  ...filters,
                  status: e.target.value as JobStatus | "all",
                })
              }
              className="field-select"
            >
              <option value="all">All statuses</option>
              <option value={JobStatus.NEW}>New</option>
              <option value={JobStatus.AVAILABLE}>Available</option>
              <option value={JobStatus.CLAIMED}>Claimed</option>
              <option value={JobStatus.APPLIED}>Applied</option>
              <option value={JobStatus.EXPIRED}>Expired</option>
            </select>
          </>
        ) : null}
      </div>
    </div>
  );
}
