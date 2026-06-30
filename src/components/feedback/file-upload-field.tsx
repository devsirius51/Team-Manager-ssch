"use client";

import { FileText, ImageIcon, Paperclip, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FeedbackAttachmentMeta } from "@/modules/feedback/types";
import { cn } from "@/lib/utils";

const MAX_FILES = 5;
const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT =
  "image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls,.png,.jpg,.jpeg,.webp";

interface FileUploadFieldProps {
  attachments: FeedbackAttachmentMeta[];
  onChange: (attachments: FeedbackAttachmentMeta[]) => void;
  className?: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIcon(mimeType: string) {
  if (mimeType.startsWith("image/")) return ImageIcon;
  return FileText;
}

export function FileUploadField({
  attachments,
  onChange,
  className,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setError("");

    const next = [...attachments];
    for (const file of Array.from(fileList)) {
      if (next.length >= MAX_FILES) {
        setError(`Maximum ${MAX_FILES} files allowed.`);
        break;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" exceeds ${formatBytes(MAX_BYTES)} limit.`);
        continue;
      }
      next.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
      });
    }
    onChange(next);
  }

  function removeAttachment(id: string) {
    onChange(attachments.filter((a) => a.id !== id));
    setError("");
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
          dragOver
            ? "border-primary bg-primary/5"
            : "border-border bg-surface-muted/40 hover:border-primary/40 hover:bg-surface-muted",
        )}
      >
        <Upload className="mb-2 h-8 w-8 text-content-subtle" />
        <p className="text-sm font-medium text-content-secondary">
          Drop files here or click to browse
        </p>
        <p className="mt-1 text-xs text-content-muted">
          Images, PDF, Word, Excel, CSV, or text · up to {MAX_FILES} files ·{" "}
          {formatBytes(MAX_BYTES)} each
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      {attachments.length > 0 && (
        <ul className="space-y-2">
          {attachments.map((file) => {
            const Icon = fileIcon(file.mimeType);
            return (
              <li
                key={file.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/50 px-3 py-2"
              >
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-content">{file.name}</p>
                  <p className="text-xs text-content-muted">
                    {formatBytes(file.size)}
                    {file.mimeType ? ` · ${file.mimeType}` : ""}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 shrink-0 p-0"
                  aria-label={`Remove ${file.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeAttachment(file.id);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {attachments.length === 0 && (
        <p className="flex items-center gap-1.5 text-xs text-content-muted">
          <Paperclip className="h-3.5 w-3.5" />
          Attach screenshots, exports, or documents to help admins understand the issue.
        </p>
      )}
    </div>
  );
}
