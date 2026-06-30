"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, ScrollText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  applicationResumeDownloadUrl,
  fetchJobApplyPackage,
  type JobApplyPackage,
} from "@/lib/api/applications";
import { ApiRequestError } from "@/lib/api/client";
import { formatDateTime, formatPostedDate } from "@/lib/utils";

export interface JobApplyPackageModalProps {
  open: boolean;
  onClose: () => void;
  jobId: string;
  profileId: string;
  fallbackTitle?: string;
  fallbackCompany?: string;
  fallbackJobUrl?: string;
}

export function JobApplyPackageModal({
  open,
  onClose,
  jobId,
  profileId,
  fallbackTitle,
  fallbackCompany,
  fallbackJobUrl,
}: JobApplyPackageModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pkg, setPkg] = useState<JobApplyPackage | null>(null);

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
    if (!open) {
      setPkg(null);
      setError("");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    setPkg(null);

    void fetchJobApplyPackage(jobId, profileId)
      .then((data) => {
        if (!cancelled) setPkg(data.package);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiRequestError
              ? err.message
              : "Could not load application details",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, jobId, profileId]);

  if (!open) return null;

  const title = pkg?.jobTitle ?? fallbackTitle ?? "Application";
  const company = pkg?.company ?? fallbackCompany ?? "";
  const jobUrl = pkg?.jobUrl ?? fallbackJobUrl;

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
        aria-labelledby="apply-package-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <h2 id="apply-package-title" className="font-semibold text-content">
              {title}
            </h2>
            {company ? (
              <p className="mt-1 text-sm text-content-muted">{company}</p>
            ) : null}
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

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {loading ? (
            <p className="text-sm text-content-muted">Loading application details…</p>
          ) : null}

          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          ) : null}

          {!loading && !error && pkg ? (
            <>
              <section className="rounded-lg border border-border bg-surface-muted/40 px-4 py-3">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-content-subtle">
                      Job link added
                    </dt>
                    <dd className="mt-0.5 text-content">
                      {formatPostedDate(pkg.jobAddedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-content-subtle">
                      Applied
                    </dt>
                    <dd className="mt-0.5 text-content">
                      {pkg.appliedAt ? formatDateTime(pkg.appliedAt) : "—"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium uppercase tracking-wide text-content-subtle">
                      Bidder
                    </dt>
                    <dd className="mt-0.5 text-content">{pkg.bidderName}</dd>
                  </div>
                </dl>
              </section>

              <section>
                <div className="mb-2 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-content">Resume used</h3>
                </div>
                {pkg.hasResume ? (
                  <div className="rounded-lg border border-border bg-surface-muted/40 px-4 py-3">
                    <p className="text-sm font-medium text-content">
                      {pkg.resumeFileName ?? "resume.pdf"}
                    </p>
                    {pkg.resumeLabel ? (
                      <p className="mt-0.5 text-xs text-content-muted">{pkg.resumeLabel}</p>
                    ) : null}
                    <a
                      href={applicationResumeDownloadUrl(pkg.applicationId)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      <Download className="h-4 w-4" />
                      Download resume
                    </a>
                  </div>
                ) : (
                  <p className="text-sm text-content-muted">
                    No resume file was stored for this application.
                  </p>
                )}
              </section>

              <section>
                <div className="mb-2 flex items-center gap-2">
                  <ScrollText className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-content">
                    Job description used
                  </h3>
                </div>
                {pkg.hasJobDescription ? (
                  <div className="max-h-[min(50vh,420px)] overflow-y-auto rounded-lg border border-border bg-surface-muted/40 px-4 py-3">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-content-muted">
                      {pkg.jobDescription}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-content-muted">
                    No job description was saved for this application.
                  </p>
                )}
              </section>
            </>
          ) : null}
        </div>

        {jobUrl ? (
          <div className="border-t border-border px-6 py-4">
            <a
              href={jobUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              Open job posting
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
