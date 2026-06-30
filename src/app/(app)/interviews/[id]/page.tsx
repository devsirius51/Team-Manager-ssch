"use client";

import { notFound } from "next/navigation";
import { use } from "react";
import { getInterviewById } from "@/lib/mock/data";
import {
  INTERVIEW_FAILED_REASON_LABELS,
  INTERVIEW_WITHDRAWN_REASON_LABELS,
  formatInterviewOutcomeReason,
} from "@/lib/interviews/outcome-reasons";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { OutcomeBadge, StatusBadge } from "@/components/ui/badge";
import { OutcomeReasonCell } from "@/components/interviews/outcome-reason-cell";
import { Button } from "@/components/ui/button";
import { formatInterviewScheduled } from "@/lib/utils";
import { ExternalLink, Video } from "lucide-react";

export default function InterviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const interview = getInterviewById(id);
  if (!interview) notFound();

  const recordedReason = formatInterviewOutcomeReason(interview);

  return (
    <>
      <PageHeader
        title={interview.jobTitle}
        description={`${interview.company} · Profile: ${interview.profileName}`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Interview details</h3>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-content-muted">Scheduled</p>
                  <p className="font-medium text-content">
                    {formatInterviewScheduled(interview.scheduledAt, interview.timezone)}
                  </p>
                </div>
                <div>
                  <p className="text-content-muted">Recruiter</p>
                  <p className="font-medium text-content">
                    {interview.recruiterName ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-content-muted">Caller</p>
                  <p className="font-medium text-content">{interview.callerName}</p>
                </div>
                <div>
                  <p className="text-content-muted">Meeting link</p>
                  {interview.meetingLink ? (
                    <a
                      href={interview.meetingLink}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Join meeting
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <p className="text-content">—</p>
                  )}
                </div>
                <div>
                  <p className="text-content-muted">Call recording</p>
                  {interview.recordingUrl ? (
                    <a
                      href={interview.recordingUrl}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Watch recording
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <p className="text-content-muted">Not uploaded yet</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-content">Meeting recording</h3>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-content-muted">
                Record the call, upload it to YouTube (unlisted is fine), then paste the
                link here so managers can review.
              </p>
              {interview.recordingUrl ? (
                <a
                  href={interview.recordingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm font-medium text-primary hover:bg-surface-elevated"
                >
                  <Video className="h-4 w-4" />
                  Open current recording
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              <div>
                <label
                  htmlFor="recording-url"
                  className="mb-1.5 block text-sm font-medium text-content-secondary"
                >
                  Recording link
                </label>
                <input
                  id="recording-url"
                  type="url"
                  defaultValue={interview.recordingUrl ?? ""}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm text-content outline-none ring-primary focus:ring-2"
                />
              </div>
              <Button className="w-full sm:w-auto">Save recording link</Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <h3 className="font-semibold text-content">Outcome</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={interview.status} />
              <OutcomeBadge outcome={interview.outcome} />
            </div>

            {recordedReason ? (
              <div className="rounded-lg border border-border-muted bg-surface-muted px-3 py-2.5">
                <p className="text-xs font-medium text-content-secondary">Recorded reason</p>
                <div className="mt-1.5">
                  <OutcomeReasonCell interview={interview} />
                </div>
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Record outcome
              </label>
              <select className="w-full rounded-lg border border-border px-3 py-2 text-sm">
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
                <option value="next_round">Next round</option>
                <option value="withdrawn">Withdrawn</option>
                <option value="no_show">No show</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Reason
                <span className="font-normal text-content-muted"> (required if failed or withdrawn)</span>
              </label>
              <select
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={interview.outcomeReason ?? ""}
              >
                <option value="">Select a reason</option>
                <optgroup label="If failed">
                  {Object.entries(INTERVIEW_FAILED_REASON_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="If withdrawn">
                  {Object.entries(INTERVIEW_WITHDRAWN_REASON_LABELS).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Additional notes
              </label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                placeholder="Brief context for managers (required for failed or withdrawn)..."
                defaultValue={interview.outcomeReasonNote ?? ""}
              />
            </div>
            <Button className="w-full">Save outcome</Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
