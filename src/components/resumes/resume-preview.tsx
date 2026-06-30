"use client";

import { RESUME_PREVIEW_SCOPED_CSS } from "@/components/resumes/resume-preview-styles";

interface ResumePreviewProps {
  html: string;
  previewCss?: string;
  themeLabel?: string;
  className?: string;
}

export function ResumePreview({ html, previewCss, themeLabel, className }: ResumePreviewProps) {
  const css = previewCss ?? RESUME_PREVIEW_SCOPED_CSS;

  return (
    <div className={className}>
      <style>{css}</style>
      {themeLabel ? (
        <p className="mb-2 text-xs text-content-muted">
          Document style: <span className="font-medium text-content">{themeLabel}</span>
        </p>
      ) : null}
      <div
        className="resume-document-preview max-h-[60vh] overflow-y-auto rounded-lg border border-border shadow-sm"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
