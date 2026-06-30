"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { use } from "react";
import {
  getApplicationById,
  getInterviewsForApplication,
} from "@/lib/mock/data";
import { getJobLinkById } from "@/modules/job-links";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ApplicationStatus } from "@/types";
import { ExternalLink, FileText } from "lucide-react";

export default function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const app = getApplicationById(id);
  if (!app) notFound();

  const job = getJobLinkById(app.jobId);
  const interviews = getInterviewsForApplication(app.id);
  const isOffered = app.status === ApplicationStatus.WON;
  const isInterviewStage = app.status === ApplicationStatus.INTERVIEW_SCHEDULED;

  return (
    <>
      <PageHeader
        title={app.jobTitle}
        description={`${app.company} · ${app.profileName} · ${app.bidderName}`}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusBadge status={app.status} />
        {isOffered && (
          <Badge tone="green">Offered {formatDate(app.offeredAt ?? app.updatedAt)}</Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Tailored resume</h3>
              <p className="text-sm text-content-muted">
                Job-specific resume variant used for this application
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted/40 p-4">
                <FileText className="h-8 w-8 shrink-0 text-primary" />
                <div>
                  {app.resumeUsed ? (
                    <>
                      <p className="font-medium text-content">{app.resumeUsed.fileName}</p>
                      <p className="mt-1 text-sm text-content-muted">{app.resumeUsed.label}</p>
                      <ButtonResumeDownload />
                    </>
                  ) : (
                    <p className="text-sm text-content-muted">Resume not recorded for this application.</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {(isInterviewStage || interviews.length > 0) && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-content">Interviews</h3>
              </CardHeader>
              <CardContent>
                {interviews.length === 0 ? (
                  <p className="text-sm text-content-muted">
                    No interviews scheduled yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {interviews.map((i) => (
                      <li
                        key={i.id}
                        className="flex items-center justify-between rounded-lg border border-border-muted px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-content">
                            {i.callerName}
                          </p>
                          <p className="text-xs text-content-muted">
                            {formatDateTime(i.scheduledAt)}
                            {i.recruiterName ? ` · ${i.recruiterName}` : ""}
                          </p>
                          <div className="mt-1 flex gap-2">
                            <StatusBadge status={i.status} />
                          </div>
                        </div>
                        <Link
                          href={`/interviews/${i.id}`}
                          className="text-sm text-primary hover:underline"
                        >
                          View
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {isOffered && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-content">Offer details</h3>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-content-muted">
                  Offer recorded on{" "}
                  <span className="font-medium text-content">
                    {formatDate(app.offeredAt ?? app.updatedAt)}
                  </span>
                </p>
                <p className="text-content-muted">
                  Winning resume:{" "}
                  <span className="font-medium text-content">
                    {app.resumeUsed?.fileName ?? "Not recorded"}
                  </span>
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <Card>
          <CardHeader>
            <h3 className="font-semibold text-content">Summary</h3>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-content-muted">Bidder</p>
              <p className="font-medium text-content">{app.bidderName}</p>
            </div>
            <div>
              <p className="text-content-muted">Profile</p>
              <p className="font-medium text-content">{app.profileName}</p>
            </div>
            <div>
              <p className="text-content-muted">Job link</p>
              {job?.url ? (
                <a
                  href={job.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Open posting
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <p className="text-content-muted">—</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function ButtonResumeDownload() {
  return (
    <button
      type="button"
      className="mt-3 text-xs font-medium text-primary hover:underline"
      onClick={() => undefined}
    >
      Download resume (mock)
    </button>
  );
}
