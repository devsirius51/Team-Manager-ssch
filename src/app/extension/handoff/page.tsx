"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const EXTENSION_MESSAGE = "agency:apply-context";
const EXTENSION_ACK_MESSAGE = `${EXTENSION_MESSAGE}:ack`;

export default function ExtensionHandoffPage() {
  const searchParams = useSearchParams();
  const [sent, setSent] = useState(false);
  const [ackTimedOut, setAckTimedOut] = useState(false);
  const embedded = searchParams.get("embed") === "1";

  const context = useMemo(
    () => ({
      jobId: searchParams.get("jobId") ?? "",
      profileId: searchParams.get("profileId") ?? "",
      jobTitle: searchParams.get("jobTitle") ?? "",
      company: searchParams.get("company") ?? "",
      profileName: searchParams.get("profileName") ?? "",
      jobUrl: searchParams.get("jobUrl") ?? "",
    }),
    [searchParams],
  );

  const isValid = Boolean(context.jobId && context.profileId);

  useEffect(() => {
    if (!isValid) return;

    const payload = {
      ...context,
      setAt: new Date().toISOString(),
    };

    const postContext = () => {
      const serialized = JSON.stringify(payload);
      try {
        sessionStorage.setItem("agency:apply-context", serialized);
        localStorage.setItem("agency:apply-context", serialized);
      } catch {
        // Ignore storage errors.
      }
      window.postMessage({ type: EXTENSION_MESSAGE, payload }, window.location.origin);
    };

    const onAck = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== EXTENSION_ACK_MESSAGE) return;
      setSent(true);
      setAckTimedOut(false);
    };

    window.addEventListener("message", onAck);
    postContext();
    const retryTimer = window.setInterval(postContext, 500);
    const timeoutTimer = window.setTimeout(() => {
      window.clearInterval(retryTimer);
      setAckTimedOut(true);
    }, embedded ? 12000 : 8000);

    return () => {
      window.removeEventListener("message", onAck);
      window.clearInterval(retryTimer);
      window.clearTimeout(timeoutTimer);
    };
  }, [context, embedded, isValid]);

  if (embedded) {
    return (
      <p className="sr-only" role="status">
        {sent
          ? "Extension context saved."
          : ackTimedOut
            ? "Could not reach extension."
            : "Sending context to extension…"}
      </p>
    );
  }

  return (
    <>
      <PageHeader
        title="Extension handoff"
        description="Send this job and profile to the capture extension before applying on the company site."
      />

      <Card className="max-w-lg">
        <CardContent className="space-y-4 py-6">
          {!isValid ? (
            <p className="text-sm text-content-muted">
              Missing <code>jobId</code> or <code>profileId</code> in the URL. Start from
              the job pool when the apply flow is wired.
            </p>
          ) : (
            <>
              <dl className="space-y-2 text-sm">
                <div>
                  <dt className="text-content-muted">Job</dt>
                  <dd className="font-medium text-content">
                    {context.jobTitle || context.jobId}
                    {context.company ? ` · ${context.company}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-content-muted">Profile</dt>
                  <dd className="font-medium text-content">
                    {context.profileName || context.profileId}
                  </dd>
                </div>
              </dl>

              {sent ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status">
                  Context sent to the extension. Open the extension popup to confirm, then
                  capture before you submit on the company site.
                </p>
              ) : ackTimedOut ? (
                <p className="text-sm text-amber-700 dark:text-amber-400" role="status">
                  Could not reach the extension. Reload this page with the extension
                  installed, or check that it is enabled on{" "}
                  <code className="text-xs">chrome://extensions</code>.
                </p>
              ) : (
                <p className="text-sm text-content-muted" role="status">
                  Sending context to the extension…
                </p>
              )}

              {context.jobUrl ? (
                <a href={context.jobUrl} target="_blank" rel="noreferrer">
                  <Button>Open job posting</Button>
                </a>
              ) : null}
            </>
          )}

          <Link href="/jobs" className="inline-block text-sm text-primary hover:underline">
            Back to applications pool
          </Link>
        </CardContent>
      </Card>
    </>
  );
}
