"use client";

import { useState } from "react";
import { Check, ClipboardCopy, Loader2, MessageCircle, Send } from "lucide-react";
import { askJobAssistant } from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import { parseAssistantReply } from "@/lib/jobs/assistant-reply";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface JobDescriptionAssistantProps {
  jobId: string;
  profileId: string;
  jobDescription: string;
  compact?: boolean;
}

function AssistantReply({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  const parsed = parseAssistantReply(content);

  async function handleCopy() {
    const text = parsed.copyText ?? parsed.raw;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.alert("Could not copy — select the text manually.");
    }
  }

  if (parsed.copyText) {
    return (
      <div className="space-y-3">
        {parsed.notes ? (
          <div className="rounded-lg border border-border/80 bg-surface-elevated/60 px-3 py-2">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-content-subtle">
              Context (for you)
            </p>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-content-muted">
              {parsed.notes}
            </p>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-lg border-2 border-primary/25 bg-surface-elevated shadow-sm">
          <div className="flex items-center justify-between gap-2 border-b border-primary/15 bg-primary-muted/40 px-3 py-2">
            <p className="text-xs font-semibold text-primary">
              Copy into application
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-7 gap-1.5 px-2 text-xs"
              onClick={() => void handleCopy()}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Copy answer
                </>
              )}
            </Button>
          </div>
          <div className="max-h-[320px] overflow-y-auto px-3 py-3">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-content">
              {parsed.copyText}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-content">
        {parsed.raw}
      </p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-7 gap-1.5 px-2 text-xs"
        onClick={() => void handleCopy()}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Copied
          </>
        ) : (
          <>
            <ClipboardCopy className="h-3.5 w-3.5" />
            Copy
          </>
        )}
      </Button>
    </div>
  );
}

export function JobDescriptionAssistant({
  jobId,
  profileId,
  jobDescription,
  compact = false,
}: JobDescriptionAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAsk(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || !jobDescription.trim() || !profileId) return;

    setLoading(true);
    setError("");
    const userMessage: ChatMessage = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");

    try {
      const { answer } = await askJobAssistant(jobId, {
        profileId,
        jobDescription: jobDescription.trim(),
        question: trimmed,
        messages: messages.slice(-8),
      });
      setMessages((prev) => [...prev, { role: "assistant", content: answer }]);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Assistant unavailable";
      setError(message);
      setMessages((prev) => prev.slice(0, -1));
      setQuestion(trimmed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full min-h-[360px] flex-col rounded-xl border border-border bg-surface-elevated">
      <div className="border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-content">Application assistant</h3>
        </div>
        <p className="mt-1 text-xs text-content-muted">
          Short, natural answers — copy the highlighted box into the form.
        </p>
      </div>

      <div
        className={cn(
          "flex-1 space-y-4 overflow-y-auto px-4 py-3",
          compact ? "min-h-[300px] max-h-[min(52vh,520px)]" : "max-h-[420px]",
        )}
      >
        {messages.length === 0 ? (
          <p className="text-sm text-content-muted">
            Try: &quot;Draft an answer for: Why are you applying for this job?&quot;
          </p>
        ) : (
          messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={cn(
                message.role === "user" ? "ml-4" : "mr-1",
              )}
            >
              <p
                className={cn(
                  "mb-1.5 text-[10px] font-semibold uppercase tracking-wide",
                  message.role === "user"
                    ? "text-right text-content-subtle"
                    : "text-content-subtle",
                )}
              >
                {message.role === "user" ? "You" : "Assistant"}
              </p>
              <div
                className={cn(
                  "rounded-lg px-3 py-2.5",
                  message.role === "user"
                    ? "bg-primary-muted text-sm text-content"
                    : "bg-surface-muted",
                )}
              >
                {message.role === "user" ? (
                  <p className="text-sm">{message.content}</p>
                ) : (
                  <AssistantReply content={message.content} />
                )}
              </div>
            </div>
          ))
        )}
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-content-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Thinking…
          </div>
        ) : null}
      </div>

      <form
        onSubmit={(event) => void handleAsk(event)}
        className="border-t border-border p-3"
      >
        {error ? (
          <p className="mb-2 text-xs text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder='e.g. Draft answer for "Why this role?"'
            className="field-input flex-1 text-sm"
            disabled={loading || !jobDescription.trim()}
          />
          <Button type="submit" size="sm" disabled={loading || !question.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
