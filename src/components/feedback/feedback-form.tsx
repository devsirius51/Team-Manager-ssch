"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { FileUploadField } from "@/components/feedback/file-upload-field";
import { submitFeedback } from "@/modules/feedback/feedback-store";
import {
  FeedbackAttachmentMeta,
  FeedbackSubmission,
} from "@/modules/feedback/types";
import { User } from "@/types";
import { cn } from "@/lib/utils";

interface FeedbackFormProps {
  user: User;
  onSubmitted: (submission: FeedbackSubmission) => void;
}

function isBodyEmpty(html: string) {
  const text = html.replace(/<[^>]*>/g, "").trim();
  return text.length === 0;
}

export function FeedbackForm({ user, onSubmitted }: FeedbackFormProps) {
  const [formKey, setFormKey] = useState(0);
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [attachments, setAttachments] = useState<FeedbackAttachmentMeta[]>([]);
  const [allowFollowUp, setAllowFollowUp] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ subject?: string; body?: string }>({});

  function validate() {
    const next: { subject?: string; body?: string } = {};
    if (!subject.trim()) next.subject = "Subject is required.";
    if (isBodyEmpty(bodyHtml)) next.body = "Please describe your feedback.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    const submission = submitFeedback(
      {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
      },
      {
        subject: subject.trim(),
        bodyHtml,
        attachments,
        allowFollowUp,
      },
    );

    setSubmitting(false);
    onSubmitted(submission);
    setFormKey((k) => k + 1);
    setSubject("");
    setBodyHtml("");
    setAttachments([]);
    setAllowFollowUp(true);
    setErrors({});
  }

  return (
    <Card>
      <CardHeader>
        <h3 className="font-semibold text-content">Submit feedback</h3>
        <p className="text-sm text-content-muted">
          Share bugs, ideas, or process issues with your admin team. Attachments and
          rich details help us respond faster once notifications are enabled.
        </p>
      </CardHeader>
      <CardContent>
        <form key={formKey} onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="feedback-subject" className="field-label">
              Subject <span className="text-red-500">*</span>
            </label>
            <input
              id="feedback-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary admins will see first"
              className={cn("field-input", errors.subject && "border-red-400")}
            />
            {errors.subject && (
              <p className="mt-1 text-xs text-red-500">{errors.subject}</p>
            )}
          </div>

          <div>
            <span className="field-label">
              Details <span className="text-red-500">*</span>
            </span>
            <RichTextEditor onChange={setBodyHtml} />
            {errors.body && (
              <p className="mt-1 text-xs text-red-500">{errors.body}</p>
            )}
            <p className="mt-1.5 text-xs text-content-muted">
              Include steps to reproduce, expected vs actual behavior, or links to affected jobs.
            </p>
          </div>

          <div>
            <span className="field-label">Attachments</span>
            <FileUploadField attachments={attachments} onChange={setAttachments} />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-surface-muted/40 px-3 py-2.5">
            <input
              type="checkbox"
              checked={allowFollowUp}
              onChange={(e) => setAllowFollowUp(e.target.checked)}
              className="mt-0.5 rounded border-border"
            />
            <span className="text-sm text-content-secondary">
              I&apos;m okay being contacted for follow-up questions about this feedback.
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button type="submit" disabled={submitting}>
              <Send className="h-4 w-4" />
              {submitting ? "Sending…" : "Send to admin"}
            </Button>
            <p className="text-xs text-content-muted">
              Mock UI — stored locally until the admin notification API is connected.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function FeedbackSuccessBanner({
  submission,
  onDismiss,
}: {
  submission: FeedbackSubmission;
  onDismiss: () => void;
}) {
  return (
    <div className="alert-info mb-4 flex flex-col gap-3 rounded-lg px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div>
          <p className="text-sm font-medium text-content">
            Feedback submitted — reference{" "}
            <code className="rounded bg-surface-elevated px-1.5 py-0.5 text-xs">
              {submission.id}
            </code>
          </p>
          <p className="mt-0.5 text-sm text-content-muted">
            Admins will be notified when the backend is connected. Your submission is saved
            on this device.
          </p>
        </div>
      </div>
      <Button type="button" variant="secondary" size="sm" onClick={onDismiss}>
        Dismiss
      </Button>
    </div>
  );
}

export function FeedbackHistory({
  items,
}: {
  items: FeedbackSubmission[];
}) {
  if (items.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <h3 className="font-semibold text-content">Your recent submissions</h3>
        <p className="text-sm text-content-muted">
          {items.length} on this device — visible to you until admin inbox ships.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.slice(0, 8).map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-border bg-surface-muted/30 px-4 py-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium text-content">{item.subject}</p>
                <p className="mt-0.5 text-xs text-content-muted">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
              {item.attachments.length > 0 && (
                <Badge tone="purple">{item.attachments.length} file(s)</Badge>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
