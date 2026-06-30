"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike, isManagerLike, resolveTeamScope } from "@/lib/auth/scope";
import { mockApplications } from "@/lib/mock/data";
import { ManagerApplicationPipeline } from "@/components/applications/manager-application-pipeline";
import {
  JobLinkCell,
  ResumeUsedCell,
} from "@/components/applications/application-table-cells";
import { getJobLinkById } from "@/modules/job-links";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, Table, Td, Th } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { Application, ApplicationStatus, UserRole } from "@/types";
import { ExternalLink, FileText } from "lucide-react";

function BidderJobLinkCell({ jobId }: { jobId: string }) {
  const job = getJobLinkById(jobId);
  if (!job?.url) {
    return <span className="text-xs text-content-muted">—</span>;
  }
  return (
    <a
      href={job.url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
    >
      Open
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

function BidderResumeUsedCell({ resume }: { resume?: Application["resumeUsed"] }) {
  if (!resume) {
    return <span className="text-xs text-content-muted">Not recorded</span>;
  }
  return (
    <div className="max-w-[200px]">
      <div className="flex items-start gap-1.5">
        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-content" title={resume.fileName}>
            {resume.fileName}
          </p>
          <p className="text-[11px] text-content-muted">{resume.label}</p>
        </div>
      </div>
    </div>
  );
}

export default function ApplicationsPage() {
  const { user } = useAuth();
  const teamId = resolveTeamScope(user);
  const orgWide = user ? isAdminLike(user.role) : false;

  if (user && isManagerLike(user.role)) {
    return (
      <>
        <PageHeader
          title="Application Pipeline"
          description={
            orgWide
              ? "Organization-wide scheduled interviews and job offers."
              : "Track scheduled interviews and job offers — each application records the tailored resume used."
          }
        />
        <ManagerApplicationPipeline teamId={teamId} />
      </>
    );
  }

  let rows = mockApplications.filter((a) => a.status !== ApplicationStatus.DRAFT);
  if (user?.role === UserRole.BIDDER) {
    rows = rows.filter((a) => a.bidderId === user.id);
  } else if (user?.role === UserRole.PROFILE_PROVIDER) {
    rows = rows.filter((a) => a.profileName === "Sam Chen");
  }

  const canApply = user?.role === UserRole.BIDDER;

  return (
    <>
      <PageHeader
        title={
          user?.role === UserRole.PROFILE_PROVIDER ? "Profile usage" : "Applications"
        }
        description={
          user?.role === UserRole.PROFILE_PROVIDER
            ? "Applications submitted using your profile (read-only)."
            : "Track application status through the pipeline."
        }
        action={
          canApply ? (
            <Link href="/applications/new">
              <Button>New application</Button>
            </Link>
          ) : undefined
        }
      />

      <DataTable>
        <Table>
          <thead>
            <tr>
              <Th>Job</Th>
              <Th>Job link</Th>
              <Th>Profile</Th>
              {user?.role !== UserRole.BIDDER && <Th>Bidder</Th>}
              <Th>Resume used</Th>
              <Th>Status</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((app) => (
              <tr key={app.id} className="hover:bg-surface-muted">
                <Td>
                  <p className="font-medium text-content">{app.jobTitle}</p>
                  <p className="text-xs text-content-muted">{app.company}</p>
                </Td>
                <Td>
                  <BidderJobLinkCell jobId={app.jobId} />
                </Td>
                <Td>{app.profileName}</Td>
                {user?.role !== UserRole.BIDDER && <Td>{app.bidderName}</Td>}
                <Td>
                  <BidderResumeUsedCell resume={app.resumeUsed} />
                </Td>
                <Td>
                  <StatusBadge status={app.status} />
                </Td>
                <Td>
                  <Link href={`/applications/${app.id}`}>
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
                  </Link>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </DataTable>
    </>
  );
}
