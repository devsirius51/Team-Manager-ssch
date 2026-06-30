"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { fetchMyApplications } from "@/lib/api/me-applications";
import { ApiRequestError } from "@/lib/api/client";
import {
  ApplicationViewButton,
  JobLinkCell,
  ResumeUsedCell,
} from "@/components/applications/application-table-cells";
import { ScheduleInterviewModal } from "@/components/interviews/schedule-interview-modal";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { ApplicationStatus } from "@/types";
import type { TeamApplicationRow } from "@/types/team-applications";

const CLOSED_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.WON,
  ApplicationStatus.LOST,
  ApplicationStatus.WITHDRAWN,
]);

function canScheduleInterview(status: ApplicationStatus) {
  return !CLOSED_STATUSES.has(status);
}

export default function MyApplicationsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<TeamApplicationRow[]>([]);
  const [scheduleTarget, setScheduleTarget] = useState<TeamApplicationRow | null>(null);

  const loadApplications = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setLoading(true);
    }
    setError("");
    try {
      const result = await fetchMyApplications();
      setRows(result.applications);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load applications";
      setError(message);
      if (!options?.silent) {
        setRows([]);
      }
    } finally {
      if (!options?.silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  return (
    <>
      <PageHeader
        title="My applications"
        description="Applications you submitted — add interview dates when a recruiter schedules one."
      />

      {error ? (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Job</Th>
              <Th>Job link</Th>
              <Th>Profile</Th>
              <Th>Resume used</Th>
              <Th>Status</Th>
              <Th>Submitted</Th>
              <Th>Updated</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 ? (
              <tr>
                <Td colSpan={9} className="py-10 text-center text-sm text-content-muted">
                  Loading applications…
                </Td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <Td colSpan={9} className="py-10 text-center text-sm text-content-muted">
                  No applications yet. Submit one from the job pool.
                </Td>
              </tr>
            ) : (
              rows.map((app, index) => (
                <tr key={app.id} className="hover:bg-surface-muted">
                  <Td className="text-content-muted">{index + 1}</Td>
                  <Td>
                    <p className="font-medium text-content">{app.jobTitle}</p>
                    <p className="text-xs text-content-muted">{app.company}</p>
                  </Td>
                  <Td>
                    <JobLinkCell jobId={app.jobId} jobUrl={app.jobUrl} />
                  </Td>
                  <Td>{app.profileName}</Td>
                  <Td>
                    <ResumeUsedCell
                      resume={app.resumeUsed}
                      jobTitle={app.jobTitle}
                      company={app.company}
                    />
                  </Td>
                  <Td>
                    <StatusBadge status={app.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-content-muted">
                    {formatDate(app.submittedAt)}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-content-muted">
                    {formatDate(app.updatedAt)}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      {canScheduleInterview(app.status) ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setScheduleTarget(app)}
                        >
                          <CalendarPlus className="mr-1 h-3.5 w-3.5" />
                          Schedule
                        </Button>
                      ) : null}
                      <ApplicationViewButton id={app.id} />
                    </div>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </DataTable>

      <ScheduleInterviewModal
        application={scheduleTarget}
        open={scheduleTarget != null}
        onClose={() => setScheduleTarget(null)}
        onScheduled={() => void loadApplications({ silent: true })}
      />
    </>
  );
}
