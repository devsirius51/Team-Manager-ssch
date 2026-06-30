"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Briefcase,
  Clock,
  ExternalLink,
  FileText,
  User,
  UserCircle,
  Video,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { assignInterviewCaller } from "@/lib/api/manager";
import { notifyInterviewCallerAssigned } from "@/lib/assignments/events";
import { getInterviewDetailFieldAccess } from "@/lib/interviews/calendar-detail-access";
import { getTimezoneShortName } from "@/lib/timezones/calendar-timezones";
import { formatInterviewScheduled } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PipelineScheduledInterview } from "@/types/application-pipeline";

export interface AssignableCaller {
  id: string;
  name: string;
}

export interface InterviewDetailModalProps {
  open: boolean;
  interview: PipelineScheduledInterview | null;
  displayTimezone: string;
  callers?: AssignableCaller[];
  onClose: () => void;
  onInterviewUpdate?: (interview: PipelineScheduledInterview) => void;
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-content-subtle" />
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium text-content-muted">{label}</dt>
        <dd className="mt-0.5 text-sm text-content">{children}</dd>
      </div>
    </div>
  );
}

export function InterviewDetailModal({
  open,
  interview,
  displayTimezone,
  callers = [],
  onClose,
  onInterviewUpdate,
}: InterviewDetailModalProps) {
  const { user } = useAuth();
  const [callerDraft, setCallerDraft] = useState("");
  const [savingCaller, setSavingCaller] = useState(false);
  const [callerError, setCallerError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!interview) {
      setCallerDraft("");
      setCallerError(null);
      return;
    }
    setCallerDraft(interview.callerId ?? "");
    setCallerError(null);
  }, [interview]);

  if (!open || !interview) return null;

  const access = getInterviewDetailFieldAccess(user?.role, user?.id, interview);
  const showOriginalTimezone = interview.timezone !== displayTimezone;
  const timezoneLabel = getTimezoneShortName(displayTimezone);
  const canChangeCaller =
    access.showCallerAssign &&
    callers.length > 0 &&
    callerDraft !== (interview.callerId ?? "");

  const handleCallerSave = async () => {
    if (!callerDraft || !canChangeCaller) return;

    const caller = callers.find((row) => row.id === callerDraft);
    if (!caller) return;

    setSavingCaller(true);
    setCallerError(null);
    try {
      await assignInterviewCaller(interview.interviewId, callerDraft);
      const updated: PipelineScheduledInterview = {
        ...interview,
        callerId: callerDraft,
        callerName: caller.name,
      };
      onInterviewUpdate?.(updated);
      notifyInterviewCallerAssigned(
        interview.interviewId,
        callerDraft,
        caller.name,
      );
    } catch (err) {
      setCallerError(
        err instanceof Error ? err.message : "Failed to assign caller",
      );
    } finally {
      setSavingCaller(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="interview-detail-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-xl"
      >
        <div className="border-b border-border px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                Scheduled interview
              </p>
              <h2
                id="interview-detail-title"
                className="mt-1 truncate text-lg font-semibold text-content"
              >
                {interview.jobTitle}
              </h2>
              <p className="mt-0.5 text-sm text-content-muted">{interview.company}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={onClose}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <dl className="space-y-4">
            <DetailRow icon={Clock} label={`When (${timezoneLabel})`}>
              <p>{formatInterviewScheduled(interview.scheduledAt, displayTimezone)}</p>
              {showOriginalTimezone && (
                <p className="mt-1 text-xs text-content-muted">
                  Stored as{" "}
                  {formatInterviewScheduled(interview.scheduledAt, interview.timezone)}
                </p>
              )}
              <p className="mt-1 text-xs text-content-muted">
                Duration: {interview.durationMinutes} minutes
              </p>
            </DetailRow>

            <DetailRow icon={UserCircle} label="Profile">
              {interview.profileName}
            </DetailRow>

            <DetailRow icon={User} label="Caller">
              {access.showCallerAssign && callers.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {interview.callerId ? (
                      <Badge tone="green">{interview.callerName}</Badge>
                    ) : (
                      <Badge tone="yellow">Unassigned</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={callerDraft}
                      onChange={(e) => setCallerDraft(e.target.value)}
                      className="field-select min-w-[180px] flex-1 text-sm"
                      disabled={savingCaller}
                    >
                      <option value="">Select caller</option>
                      {callers.map((caller) => (
                        <option key={caller.id} value={caller.id}>
                          {caller.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!canChangeCaller || savingCaller}
                      onClick={() => void handleCallerSave()}
                    >
                      {savingCaller
                        ? "Saving…"
                        : interview.callerId
                          ? "Change"
                          : "Assign"}
                    </Button>
                  </div>
                  {callerError ? (
                    <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                      {callerError}
                    </p>
                  ) : null}
                </div>
              ) : (
                interview.callerName
              )}
            </DetailRow>

            {access.showBidder && (
              <DetailRow icon={Briefcase} label="Bidder">
                {interview.bidderName}
              </DetailRow>
            )}

            {access.showRecruiter && interview.recruiterName && (
              <DetailRow icon={User} label="Recruiter">
                {interview.recruiterName}
              </DetailRow>
            )}

            {access.showResume && interview.resumeUsed && (
              <DetailRow icon={FileText} label="Resume used">
                <p>{interview.resumeUsed.fileName}</p>
                <p className="text-xs text-content-muted">{interview.resumeUsed.label}</p>
              </DetailRow>
            )}
          </dl>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-6 py-4">
          {access.showMeetingLink && interview.meetingLink && (
            <a
              href={interview.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover"
            >
              <Video className="h-4 w-4" />
              Join meeting
            </a>
          )}
          {access.showJobPosting && (
            <a
              href={interview.jobUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-content hover:bg-surface-muted"
            >
              <ExternalLink className="h-4 w-4" />
              Job posting
            </a>
          )}
          {access.showApplicationLink && (
            <Link href={`/applications/${interview.applicationId}`} onClick={onClose}>
              <Button variant="secondary" size="sm">
                Application details
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
