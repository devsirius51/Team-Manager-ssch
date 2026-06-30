import Link from "next/link";
import { useState } from "react";
import { ExternalLink, FileText, ScrollText } from "lucide-react";
import { getJobLinkById } from "@/modules/job-links";
import { Button } from "@/components/ui/button";
import { Application } from "@/types";
import { JobDescriptionModal } from "@/components/reports/job-description-modal";
import {
  applicationResumeDownloadUrl,
  fetchApplicationJobDescription,
} from "@/lib/api/applications";
import { ApiRequestError } from "@/lib/api/client";

export function JobLinkCell({
  jobId,
  jobUrl,
}: {
  jobId: string;
  jobUrl?: string;
}) {
  const job = jobUrl ? null : getJobLinkById(jobId);
  const url = jobUrl ?? job?.url;
  if (!url) {
    return <span className="text-xs text-content-muted">—</span>;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
    >
      Open
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export function ResumeUsedCell({
  resume,
  jobTitle,
  company,
}: {
  resume?: Application["resumeUsed"];
  jobTitle?: string;
  company?: string;
}) {
  const [jdOpen, setJdOpen] = useState(false);
  const [jdText, setJdText] = useState("");
  const [jdLoading, setJdLoading] = useState(false);

  async function openJobDescription() {
    if (!resume?.applicationId || !resume.hasJobDescription) return;
    setJdLoading(true);
    try {
      const data = await fetchApplicationJobDescription(resume.applicationId);
      setJdText(data.jobDescription);
      setJdOpen(true);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load job description";
      window.alert(message);
    } finally {
      setJdLoading(false);
    }
  }

  if (!resume) {
    return <span className="text-xs text-content-muted">Not recorded</span>;
  }

  return (
    <>
      <div className="max-w-[220px] space-y-1">
        <div className="flex items-start gap-1.5">
          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <div className="min-w-0">
            <p
              className="truncate text-xs font-medium text-content"
              title={resume.fileName}
            >
              {resume.fileName}
            </p>
            <p className="text-[11px] text-content-muted">{resume.label}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 pl-5">
          {resume.hasStoredFile ? (
            <a
              href={applicationResumeDownloadUrl(resume.applicationId)}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-medium text-primary hover:underline"
            >
              Download
            </a>
          ) : null}
          {resume.hasJobDescription ? (
            <button
              type="button"
              onClick={() => void openJobDescription()}
              disabled={jdLoading}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-50"
            >
              <ScrollText className="h-3 w-3" />
              {jdLoading ? "Loading…" : "View JD"}
            </button>
          ) : null}
        </div>
      </div>

      <JobDescriptionModal
        open={jdOpen}
        onClose={() => setJdOpen(false)}
        jobTitle={jobTitle ?? "Application"}
        company={company ?? ""}
        jobUrl="#"
        description={jdText}
        techStack={[]}
      />
    </>
  );
}

export function ApplicationViewButton({ id }: { id: string }) {
  return (
    <Link href={`/applications/${id}`}>
      <Button variant="ghost" size="sm">
        View
      </Button>
    </Link>
  );
}
