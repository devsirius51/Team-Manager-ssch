"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useJobLinks } from "@/modules/job-links/job-links-context";
import {
  ADD_NEW_REASON_VALUE,
  EXPLICIT_ELIGIBLE_VALUE,
  UNSET_REASON_VALUE,
} from "@/modules/job-links/skip-reasons/types";
import {
  getEffectiveProfileSkipReason,
  getPolicySkipReason,
  isProfileApplied,
} from "@/modules/job-links/utils";
import { WorkMode } from "@/types";
import { JobLink } from "@/modules/job-links/types";
import { POOL_COMPACT_SELECT } from "@/modules/job-links/job-pool-status-styles";
import { cn } from "@/lib/utils";

interface SkipReasonSelectProps {
  jobId: string;
  value: string | null;
  workMode: WorkMode;
  profileId?: string;
  job?: JobLink;
  canEdit?: boolean;
  compact?: boolean;
  pool?: boolean;
  className?: string;
  onSkipReasonChange?: (
    jobId: string,
    profileId: string | undefined,
    reason: string | null,
  ) => void;
}

export function SkipReasonSelect({
  jobId,
  value,
  workMode,
  profileId,
  job: jobProp,
  canEdit = true,
  compact = false,
  pool = false,
  className,
  onSkipReasonChange,
}: SkipReasonSelectProps) {
  const {
    skipReasons,
    setJobSkipReason,
    setProfileSkipReason,
    addSkipReason,
    getJobLink,
    getSkipReasonLabel,
  } = useJobLinks();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const job = jobProp ?? getJobLink(jobId);
  const isProfileMode = Boolean(profileId && job);
  const applied = isProfileMode && profileId ? isProfileApplied(job!, profileId) : false;
  const policySkip = isProfileMode && job ? getPolicySkipReason(job) : null;
  const effectiveValue =
    isProfileMode && profileId && job
      ? getEffectiveProfileSkipReason(job, profileId)
      : value;

  const showEligibleOption = workMode === WorkMode.REMOTE && !applied && !policySkip;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setAdding(false);
        setFilter("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function persistReason(reason: string | null) {
    if (onSkipReasonChange) {
      onSkipReasonChange(jobId, profileId, reason);
      return;
    }
    if (profileId) {
      setProfileSkipReason(jobId, profileId, reason);
    } else {
      setJobSkipReason(jobId, reason);
    }
  }

  function handlePick(next: string) {
    if (next === ADD_NEW_REASON_VALUE) {
      setAdding(true);
      setError("");
      setFilter("");
      return;
    }
    setAdding(false);
    setOpen(false);
    setFilter("");
    if (next === UNSET_REASON_VALUE) return;
    const reason = next === EXPLICIT_ELIGIBLE_VALUE ? EXPLICIT_ELIGIBLE_VALUE : next;
    persistReason(reason);
  }

  function handleAddReason(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setError("Enter a reason name");
      return;
    }
    try {
      const created = addSkipReason(trimmed);
      persistReason(created.id);
      setNewLabel("");
      setAdding(false);
      setError("");
      setOpen(false);
      setFilter("");
    } catch {
      setError("Could not add reason");
    }
  }

  const triggerLabel = useMemo(() => {
    if (effectiveValue === EXPLICIT_ELIGIBLE_VALUE) {
      return pool ? "Eligible" : "— Eligible —";
    }
    if (effectiveValue) return getSkipReasonLabel(effectiveValue);
    return pool ? "Eligibility" : "Select reason…";
  }, [effectiveValue, getSkipReasonLabel, pool]);

  const filteredReasons = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return skipReasons;
    return skipReasons.filter((r) => r.label.toLowerCase().includes(q));
  }, [filter, skipReasons]);

  if (isProfileMode && applied) {
    return <span className="text-xs text-content-subtle">—</span>;
  }

  if (isProfileMode && policySkip) {
    const label = skipReasons.find((r) => r.id === policySkip)?.label ?? policySkip;
    return (
      <span className="text-xs font-medium text-content-secondary">{label}</span>
    );
  }

  if (!canEdit) {
    if (!effectiveValue || effectiveValue === EXPLICIT_ELIGIBLE_VALUE) {
      if (effectiveValue === EXPLICIT_ELIGIBLE_VALUE) {
        return (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Eligible
          </span>
        );
      }
      return <span className="text-xs text-content-subtle">—</span>;
    }
    return (
      <span className="text-xs font-medium text-content-secondary">
        {getSkipReasonLabel(effectiveValue)}
      </span>
    );
  }

  return (
    <div ref={rootRef} className={cn(pool ? "relative w-full min-w-0" : "relative min-w-[148px]", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          pool
            ? cn(
                POOL_COMPACT_SELECT,
                "flex items-center justify-between gap-1 text-left font-medium",
                effectiveValue === EXPLICIT_ELIGIBLE_VALUE
                  ? "border-violet-300/80 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200"
                  : !effectiveValue && "text-content-muted",
              )
            : cn(
                "field-select flex w-full items-center justify-between gap-2 text-left",
                compact ? "py-1.5 text-xs" : "text-sm",
                !effectiveValue && "text-content-muted",
              ),
        )}
      >
        <span className="truncate">{triggerLabel}</span>
        <ChevronDown className={cn("h-3 w-3 shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          className={cn(
            "absolute left-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-border bg-surface-elevated shadow-lg",
            pool ? "w-[min(240px,calc(100vw-2rem))]" : "w-[min(280px,calc(100vw-2rem))]",
          )}
        >
          {!adding ? (
            <>
              <div className="border-b border-border p-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-content-subtle" />
                  <input
                    type="search"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter reasons…"
                    className="field-input w-full py-1.5 pl-8 pr-2 text-xs"
                    autoFocus
                  />
                </div>
              </div>
              <ul className="max-h-48 overflow-y-auto py-1">
                {showEligibleOption && (
                  <li>
                    <button
                      type="button"
                      onClick={() => handlePick(EXPLICIT_ELIGIBLE_VALUE)}
                      className={cn(
                        "w-full px-3 py-2 text-left text-xs hover:bg-surface-muted",
                        effectiveValue === EXPLICIT_ELIGIBLE_VALUE &&
                          "bg-primary/10 font-medium text-primary",
                      )}
                    >
                      — Eligible —
                    </button>
                  </li>
                )}
                {filteredReasons.map((reason) => (
                  <li key={reason.id}>
                    <button
                      type="button"
                      onClick={() => handlePick(reason.id)}
                      className={cn(
                        "w-full px-3 py-2 text-left text-xs hover:bg-surface-muted",
                        effectiveValue === reason.id &&
                          "bg-primary/10 font-medium text-primary",
                      )}
                    >
                      {reason.label}
                      {!reason.isSystem ? " (custom)" : ""}
                    </button>
                  </li>
                ))}
                {filteredReasons.length === 0 && !showEligibleOption && (
                  <li className="px-3 py-4 text-center text-xs text-content-muted">
                    No matching reasons
                  </li>
                )}
                <li className="border-t border-border">
                  <button
                    type="button"
                    onClick={() => handlePick(ADD_NEW_REASON_VALUE)}
                    className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-xs text-primary hover:bg-surface-muted"
                  >
                    <Plus className="h-3 w-3" />
                    Add new reason…
                  </button>
                </li>
              </ul>
            </>
          ) : (
            <form onSubmit={handleAddReason} className="space-y-2 p-3">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Low salary, Wrong timezone"
                className="field-input py-1.5 text-xs"
                autoFocus
              />
              {error && <p className="text-xs text-red-500">{error}</p>}
              <div className="flex gap-1">
                <Button type="submit" size="sm" className="flex-1">
                  <Plus className="h-3 w-3" />
                  Add & apply
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAdding(false);
                    setNewLabel("");
                    setError("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
