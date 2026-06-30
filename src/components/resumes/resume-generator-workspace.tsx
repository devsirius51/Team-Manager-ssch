"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileText, FolderOpen, Loader2 } from "lucide-react";
import { ResumePreview } from "@/components/resumes/resume-preview";
import { generateResume, downloadResumeFromResult } from "@/lib/api/resumes";
import { ApiRequestError } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { buildJobResumeDownloadLayout } from "@/lib/resumes/download-filename";
import { resolveJobMetadataFields } from "@/modules/job-links/display";
import {
  canPickResumeDownloadFolder,
  pickResumeDownloadRootFolder,
  saveResumeForJobDownload,
} from "@/lib/resumes/save-job-resume-download";
import type { Profile } from "@/types";
import type { GenerateResumeResult } from "@/types/resume-generation";

export interface ResumeGeneratorWorkspaceProps {
  profiles: Profile[];
  profileId: string;
  onProfileIdChange?: (profileId: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  jobId?: string;
  jobRole?: string;
  jobCompany?: string;
  jobUrl?: string;
  /** When false, user must click download (recommended on parallel apply pages) */
  autoDownloadOnGenerate?: boolean;
  lockProfile?: boolean;
  lockJobDescription?: boolean;
  readOnly?: boolean;
  loadingProfiles?: boolean;
  compact?: boolean;
  onGenerated?: (result: GenerateResumeResult) => void;
}

export function ResumeGeneratorWorkspace({
  profiles,
  profileId,
  onProfileIdChange,
  jobDescription,
  onJobDescriptionChange,
  jobId,
  jobRole,
  jobCompany,
  jobUrl,
  autoDownloadOnGenerate = true,
  lockProfile = false,
  lockJobDescription = false,
  readOnly = false,
  loadingProfiles = false,
  compact = false,
  onGenerated,
}: ResumeGeneratorWorkspaceProps) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<GenerateResumeResult | null>(null);
  const [downloadBlob, setDownloadBlob] = useState<Blob | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState("");
  const [folderPickerSupported] = useState(() => canPickResumeDownloadFolder());

  const selectedProfile = useMemo(
    () => profiles.find((profile) => profile.id === profileId) ?? null,
    [profiles, profileId],
  );

  const resolvedMetadata = useMemo(
    () =>
      resolveJobMetadataFields({
        role: jobRole,
        company: jobCompany,
        extractedRole: result?.jobTitle,
        extractedCompany: result?.companyName,
      }),
    [jobRole, jobCompany, result?.jobTitle, result?.companyName],
  );

  const downloadLayout = useMemo(() => {
    if (!selectedProfile) return null;
    return buildJobResumeDownloadLayout({
      profileDisplayName: selectedProfile.displayName,
      company: resolvedMetadata.company,
      role: resolvedMetadata.role,
      jobUrl,
    });
  }, [selectedProfile, resolvedMetadata.company, resolvedMetadata.role, jobUrl]);

  async function saveDownloadBlob(blob: Blob, promptForRootFolder: boolean) {
    if (!selectedProfile) return;
    setDownloading(true);
    setDownloadNotice("");
    try {
      const saveResult = await saveResumeForJobDownload(
        blob,
        {
          profileDisplayName: selectedProfile.displayName,
          company: resolvedMetadata.company,
          role: resolvedMetadata.role,
          jobUrl,
        },
        { promptForRootFolder },
      );
      setDownloadNotice(saveResult.message ?? `Saved ${saveResult.layout.relativePath}`);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not save resume";
      setError(message);
    } finally {
      setDownloading(false);
    }
  }

  useEffect(() => {
    setResult(null);
    setDownloadBlob(null);
    setError("");
    setDownloadNotice("");
  }, [profileId, jobId]);

  async function handleGenerate(event: React.FormEvent) {
    event.preventDefault();
    if (!profileId) {
      setError("Select a profile first");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Paste the job description");
      return;
    }

    setGenerating(true);
    setError("");
    setResult(null);
    setDownloadBlob(null);

    try {
      const response = await generateResume({
        profileId,
        jobDescription: jobDescription.trim(),
        jobId,
      });
      setResult(response.result);
      const blob = downloadResumeFromResult(response.result, { save: false });
      setDownloadBlob(blob);
      if (autoDownloadOnGenerate) {
        await saveDownloadBlob(blob, true);
      }
      onGenerated?.(response.result);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to generate resume";
      setError(message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader className={compact ? "px-4 py-3" : undefined}>
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-content">Generate</h2>
          </div>
        </CardHeader>
        <CardContent className={compact ? "px-4 pb-4" : undefined}>
          <form onSubmit={(event) => void handleGenerate(event)} className="space-y-4">
            {error ? (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            ) : null}

            <div>
              <label className="field-label" htmlFor="resume-profile">
                Bench profile
              </label>
              <select
                id="resume-profile"
                className="field-select w-full"
                value={profileId}
                onChange={(event) => onProfileIdChange?.(event.target.value)}
                disabled={loadingProfiles || profiles.length === 0 || lockProfile}
                required
              >
                <option value="">
                  {loadingProfiles ? "Loading profiles…" : "Select profile"}
                </option>
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.displayName} — {profile.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="resume-job-description">
                Job description
              </label>
              <textarea
                id="resume-job-description"
                className={`field-input w-full font-mono text-sm ${compact ? "min-h-[200px]" : "min-h-[280px]"}`}
                placeholder="Paste the full job posting here…"
                value={jobDescription}
                onChange={(event) => onJobDescriptionChange(event.target.value)}
                readOnly={lockJobDescription || readOnly}
                required
              />
            </div>

            <Button type="submit" disabled={generating || loadingProfiles || !profileId || readOnly}>
              {generating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating…
                </>
              ) : (
                "Generate resume"
              )}
            </Button>

            {generating ? (
              <p className="text-sm text-content-muted">
                This usually takes 60–150 seconds.
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className={compact ? "px-4 py-3" : undefined}>
          <h2 className="font-semibold text-content">Result</h2>
          {selectedProfile ? (
            <p className="text-sm text-content-muted">
              {selectedProfile.displayName} · {selectedProfile.title}
            </p>
          ) : null}
        </CardHeader>
        <CardContent className={compact ? "px-4 pb-4" : undefined}>
          {!result ? (
            <p className="text-sm text-content-muted">
              {autoDownloadOnGenerate
                ? "When generation finishes, the resume saves into a company folder as the profile name."
                : "Preview appears here when ready. Download from this tab — a company folder is created with the profile name as the file."}
            </p>
          ) : (
            <div className="space-y-4">
              {downloadLayout ? (
                <div className="rounded-lg border border-primary/30 bg-primary-muted/30 px-3 py-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">
                    Save location
                  </p>
                  <p className="mt-1 font-mono text-sm text-content">
                    {downloadLayout.relativePath}
                  </p>
                  {(resolvedMetadata.role || resolvedMetadata.company) && (
                    <p className="mt-1 text-xs text-content-muted">
                      {resolvedMetadata.role ?? "Role"}
                      {resolvedMetadata.company ? ` @ ${resolvedMetadata.company}` : null}
                    </p>
                  )}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={downloading}
                  onClick={() => {
                    if (!result) return;
                    void (async () => {
                      const blob =
                        downloadBlob ?? downloadResumeFromResult(result, { save: false });
                      if (!downloadBlob) setDownloadBlob(blob);
                      await saveDownloadBlob(blob, true);
                    })();
                  }}
                >
                  {downloading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  {resolvedMetadata.company ? `Save for ${resolvedMetadata.company}` : "Save resume"}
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
              </div>

              {downloadNotice ? (
                <p className="text-xs text-content-muted">{downloadNotice}</p>
              ) : null}

              <ResumePreview
                html={result.resumeHtml}
                previewCss={result.previewCss}
                themeLabel={result.themeLabel}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
