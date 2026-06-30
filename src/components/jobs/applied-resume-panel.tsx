"use client";

import { useState } from "react";
import { Download, FileText, FolderOpen, Loader2, ScrollText } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  applicationResumeDownloadUrl,
  type JobApplyPackage,
} from "@/lib/api/applications";
import { buildJobResumeDownloadLayout } from "@/lib/resumes/download-filename";
import {
  canPickResumeDownloadFolder,
  pickResumeDownloadRootFolder,
  saveResumeForJobDownload,
} from "@/lib/resumes/save-job-resume-download";
import { formatDateTime } from "@/lib/utils";

export interface AppliedResumePanelProps {
  pkg: JobApplyPackage;
  compact?: boolean;
}

function profileNameFromResumeFileName(fileName: string | null): string {
  if (!fileName) return "Candidate";
  return fileName.replace(/\.pdf$/i, "").trim() || "Candidate";
}

export function AppliedResumePanel({ pkg, compact = false }: AppliedResumePanelProps) {
  const resumeUrl = pkg.hasResume ? applicationResumeDownloadUrl(pkg.applicationId) : null;
  const [downloading, setDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState("");
  const folderPickerSupported = canPickResumeDownloadFolder();

  const profileDisplayName = profileNameFromResumeFileName(pkg.resumeFileName);
  const downloadLayout = buildJobResumeDownloadLayout({
    profileDisplayName,
    company: pkg.company,
    role: pkg.jobTitle,
    jobUrl: pkg.jobUrl,
  });

  async function handleSaveResume(promptForRootFolder: boolean) {
    if (!resumeUrl) return;
    setDownloading(true);
    setDownloadNotice("");
    try {
      const response = await fetch(resumeUrl);
      if (!response.ok) throw new Error("Could not fetch resume");
      const blob = await response.blob();
      const saveResult = await saveResumeForJobDownload(
        blob,
        {
          profileDisplayName,
          company: pkg.company,
          role: pkg.jobTitle,
          jobUrl: pkg.jobUrl,
        },
        { promptForRootFolder },
      );
      setDownloadNotice(saveResult.message ?? `Saved ${saveResult.layout.relativePath}`);
    } catch {
      setDownloadNotice("Could not save resume — try opening the file link instead.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader className={compact ? "px-4 py-3" : undefined}>
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-content">Resume used</h2>
          </div>
          {pkg.appliedAt ? (
            <p className="text-xs text-content-muted">
              Applied {formatDateTime(pkg.appliedAt)}
            </p>
          ) : null}
        </CardHeader>
        <CardContent className={compact ? "px-4 pb-4" : undefined}>
          {pkg.hasResume && resumeUrl ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-content">
                  {profileDisplayName}.pdf
                </p>
                <p className="mt-0.5 font-mono text-xs text-content-muted">
                  {downloadLayout.relativePath}
                </p>
                {pkg.resumeLabel ? (
                  <p className="mt-0.5 text-xs text-content-muted">{pkg.resumeLabel}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={downloading}
                  onClick={() => void handleSaveResume(true)}
                >
                  {downloading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  Save for {pkg.company}
                </Button>
                {folderPickerSupported ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={downloading}
                    onClick={() => {
                      void pickResumeDownloadRootFolder().then((handle) => {
                        if (handle) {
                          setDownloadNotice(
                            "Save folder updated — company folders will be created inside it.",
                          );
                        }
                      });
                    }}
                  >
                    <FolderOpen className="mr-2 h-4 w-4" />
                    Choose save folder
                  </Button>
                ) : null}
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 self-center text-sm text-primary hover:underline"
                >
                  Open file
                </a>
              </div>
              {downloadNotice ? (
                <p className="text-xs text-content-muted">{downloadNotice}</p>
              ) : null}
              <iframe
                src={resumeUrl}
                title={`Resume: ${profileDisplayName}.pdf`}
                className="h-[min(60vh,720px)] w-full rounded-lg border border-border bg-white"
              />
            </div>
          ) : (
            <p className="text-sm text-content-muted">
              No resume file was stored for this application.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className={compact ? "px-4 py-3" : undefined}>
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-content">Job description used</h2>
          </div>
        </CardHeader>
        <CardContent className={compact ? "px-4 pb-4" : undefined}>
          {pkg.hasJobDescription ? (
            <div className="max-h-[min(60vh,720px)] overflow-y-auto rounded-lg border border-border bg-surface-muted/40 px-4 py-3">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-content-muted">
                {pkg.jobDescription}
              </p>
            </div>
          ) : (
            <p className="text-sm text-content-muted">
              No job description was saved for this application.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
