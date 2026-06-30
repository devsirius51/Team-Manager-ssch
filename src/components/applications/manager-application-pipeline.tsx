"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { fetchApplicationPipeline } from "@/lib/api/application-pipeline";
import { fetchInterviewAssignments } from "@/lib/api/manager";
import { ApiRequestError } from "@/lib/api/client";
import {
  INTERVIEW_CALLER_ASSIGNED_EVENT,
  type InterviewCallerAssignedDetail,
} from "@/lib/assignments/events";
import {
  JobLinkCell,
  ResumeUsedCell,
} from "@/components/applications/application-table-cells";
import {
  InterviewScheduleCalendar,
} from "@/components/applications/interview-schedule-calendar";
import type { AssignableCaller } from "@/components/applications/interview-detail-modal";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import type {
  ApplicationPipelineResponse,
  PipelineScheduledInterview,
} from "@/types/application-pipeline";

interface ManagerApplicationPipelineProps {
  teamId: string | null;
}

function patchScheduledInterview(
  interviews: PipelineScheduledInterview[],
  updated: PipelineScheduledInterview,
) {
  return interviews.map((row) =>
    row.interviewId === updated.interviewId ? updated : row,
  );
}

export function ManagerApplicationPipeline({ teamId }: ManagerApplicationPipelineProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<ApplicationPipelineResponse | null>(null);
  const [callers, setCallers] = useState<AssignableCaller[]>([]);

  const loadPipeline = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) {
        setLoading(true);
      }
      setError("");
      try {
        const [result, assignments] = await Promise.all([
          fetchApplicationPipeline(teamId),
          fetchInterviewAssignments(teamId),
        ]);
        setData(result);
        setCallers(assignments[0]?.callers ?? []);
      } catch (err) {
        const message =
          err instanceof ApiRequestError
            ? err.message
            : "Could not load application pipeline";
        setError(message);
        if (!options?.silent) {
          setData(null);
          setCallers([]);
        }
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [teamId],
  );

  useEffect(() => {
    void loadPipeline();
  }, [loadPipeline]);

  useEffect(() => {
    const onCallerAssigned = (event: Event) => {
      const { interviewId, callerId, callerName } = (
        event as CustomEvent<InterviewCallerAssignedDetail>
      ).detail;

      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          scheduledInterviews: prev.scheduledInterviews.map((row) =>
            row.interviewId === interviewId
              ? { ...row, callerId, callerName }
              : row,
          ),
        };
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadPipeline({ silent: true });
      }
    };

    const onFocus = () => {
      void loadPipeline({ silent: true });
    };

    window.addEventListener(INTERVIEW_CALLER_ASSIGNED_EVENT, onCallerAssigned);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener(INTERVIEW_CALLER_ASSIGNED_EVENT, onCallerAssigned);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [loadPipeline]);

  const handleInterviewUpdate = useCallback((updated: PipelineScheduledInterview) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scheduledInterviews: patchScheduledInterview(
          prev.scheduledInterviews,
          updated,
        ),
      };
    });
  }, []);

  const scheduled = data?.scheduledInterviews ?? [];
  const offered = data?.offeredApplications ?? [];

  return (
    <div className="space-y-4">
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">Scheduled interviews</h3>
          <p className="text-sm text-content-muted">
            Calendar view of active interviews — click an event for caller, meeting link, and
            resume details
          </p>
        </CardHeader>
        <CardContent>
          {loading && !data ? (
            <p className="py-10 text-center text-sm text-content-muted">
              Loading interview calendar…
            </p>
          ) : (
            <InterviewScheduleCalendar
              interviews={scheduled}
              callers={callers}
              onInterviewUpdate={handleInterviewUpdate}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-content">Offered jobs</h3>
          <p className="text-sm text-content-muted">
            Offers won — includes the tailored resume submitted for each role
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {loading && !data ? (
            <p className="px-6 py-10 text-center text-sm text-content-muted">
              Loading offers…
            </p>
          ) : offered.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-content-muted">
              No job offers recorded yet.
            </p>
          ) : (
            <DataTable>
              <Table>
                <thead>
                  <tr>
                    <Th>Job</Th>
                    <Th>Job link</Th>
                    <Th>Profile</Th>
                    <Th>Bidder</Th>
                    <Th>Resume used</Th>
                    <Th>Offered on</Th>
                    <Th></Th>
                  </tr>
                </thead>
                <tbody>
                  {offered.map((app) => (
                    <tr key={app.applicationId} className="hover:bg-surface-muted">
                      <Td>
                        <p className="font-medium text-content">{app.jobTitle}</p>
                        <p className="text-xs text-content-muted">{app.company}</p>
                      </Td>
                      <Td>
                        <JobLinkCell jobId={app.jobId} jobUrl={app.jobUrl} />
                      </Td>
                      <Td>{app.profileName}</Td>
                      <Td>{app.bidderName}</Td>
                      <Td>
                        <ResumeUsedCell resume={app.resumeUsed} />
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-content-muted">
                        {formatDate(app.offeredAt)}
                      </Td>
                      <Td>
                        <Link href={`/applications/${app.applicationId}`}>
                          <Button variant="ghost" size="sm">
                            Details
                          </Button>
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </DataTable>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
