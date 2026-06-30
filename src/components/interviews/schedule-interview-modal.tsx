"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, X } from "lucide-react";
import { createScheduledInterview } from "@/lib/api/interviews";
import { ApiRequestError } from "@/lib/api/client";
import {
  buildCalendarTimezoneOptions,
  getBrowserTimezone,
} from "@/lib/timezones/calendar-timezones";
import {
  convertLocalDateTimeBetweenTimezones,
  defaultLocalDateTimeInTimezone,
} from "@/lib/timezones/zoned-datetime";
import { Button } from "@/components/ui/button";
import type { TeamApplicationRow } from "@/types/team-applications";

export interface ScheduleInterviewCallerOption {
  id: string;
  name: string;
}

interface ScheduleInterviewModalProps {
  application: TeamApplicationRow | null;
  open: boolean;
  onClose: () => void;
  onScheduled?: () => void;
  callers?: ScheduleInterviewCallerOption[];
  showBidderField?: boolean;
}

function defaultLocalDateTimeValue() {
  return defaultLocalDateTimeInTimezone(getBrowserTimezone());
}

export function ScheduleInterviewModal({
  application,
  open,
  onClose,
  onScheduled,
  callers = [],
  showBidderField = false,
}: ScheduleInterviewModalProps) {
  const [scheduledAtLocal, setScheduledAtLocal] = useState(defaultLocalDateTimeValue);
  const [timezone, setTimezone] = useState(getBrowserTimezone);
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [recruiterName, setRecruiterName] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [callerId, setCallerId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const timezoneOptions = buildCalendarTimezoneOptions();

  function handleTimezoneChange(nextTimezone: string) {
    setScheduledAtLocal((current) =>
      convertLocalDateTimeBetweenTimezones(current, timezone, nextTimezone),
    );
    setTimezone(nextTimezone);
  }

  useEffect(() => {
    if (!open) return;
    setScheduledAtLocal(defaultLocalDateTimeValue());
    setTimezone(getBrowserTimezone());
    setDurationMinutes("60");
    setRecruiterName("");
    setRecruiterEmail("");
    setMeetingLink("");
    setCallerId("");
    setError("");
  }, [open, application?.id]);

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

  if (!open || !application) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!application) return;

    setSubmitting(true);
    setError("");
    try {
      await createScheduledInterview({
        applicationId: application.id,
        scheduledAtLocal,
        timezone,
        durationMinutes: Number(durationMinutes) || 60,
        recruiterName: recruiterName || null,
        recruiterEmail: recruiterEmail || null,
        meetingLink: meetingLink || null,
        callerId: callerId || null,
      });
      onScheduled?.();
      onClose();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to schedule interview");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close schedule dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-surface-elevated p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2 text-primary">
              <CalendarPlus className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Schedule interview
              </span>
            </div>
            <h2 className="font-semibold text-content">{application.jobTitle}</h2>
            <p className="text-sm text-content-muted">
              {application.company} · {application.profileName}
              {showBidderField ? ` · ${application.bidderName}` : ""}
            </p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="schedule-datetime">
                Date & time
              </label>
              <input
                id="schedule-datetime"
                type="datetime-local"
                step="60"
                className="field-input w-full"
                value={scheduledAtLocal}
                onChange={(event) => setScheduledAtLocal(event.target.value)}
                required
              />
              <p className="mt-1 text-xs text-content-muted">
                Interpreted in the timezone selected below.
              </p>
            </div>

            <div>
              <label className="field-label" htmlFor="schedule-timezone">
                Timezone
              </label>
              <select
                id="schedule-timezone"
                className="field-select w-full"
                value={timezone}
                onChange={(event) => handleTimezoneChange(event.target.value)}
                required
              >
                {timezoneOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="schedule-duration">
                Duration (minutes)
              </label>
              <input
                id="schedule-duration"
                type="number"
                min={15}
                step={15}
                className="field-input w-full"
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(event.target.value)}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="schedule-recruiter">
                Recruiter name
              </label>
              <input
                id="schedule-recruiter"
                className="field-input w-full"
                value={recruiterName}
                onChange={(event) => setRecruiterName(event.target.value)}
                placeholder="Jane Smith"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="schedule-recruiter-email">
                Recruiter email
              </label>
              <input
                id="schedule-recruiter-email"
                type="email"
                className="field-input w-full"
                value={recruiterEmail}
                onChange={(event) => setRecruiterEmail(event.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="schedule-meeting-link">
                Meeting link
              </label>
              <input
                id="schedule-meeting-link"
                type="url"
                className="field-input w-full"
                value={meetingLink}
                onChange={(event) => setMeetingLink(event.target.value)}
                placeholder="https://meet.google.com/..."
              />
            </div>

            {callers.length > 0 ? (
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="schedule-caller">
                  Assign caller (optional)
                </label>
                <select
                  id="schedule-caller"
                  className="field-select w-full"
                  value={callerId}
                  onChange={(event) => setCallerId(event.target.value)}
                >
                  <option value="">Unassigned</option>
                  {callers.map((caller) => (
                    <option key={caller.id} value={caller.id}>
                      {caller.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Add to calendar"}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
