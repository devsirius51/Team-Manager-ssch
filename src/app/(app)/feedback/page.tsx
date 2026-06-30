"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import {
  FeedbackForm,
  FeedbackHistory,
  FeedbackSuccessBanner,
} from "@/components/feedback/feedback-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { listFeedbackForBidder } from "@/modules/feedback/feedback-store";
import { FeedbackSubmission } from "@/modules/feedback/types";
import { UserRole } from "@/types";
import { Bell, MessageSquarePlus, ShieldCheck } from "lucide-react";

export default function FeedbackPage() {
  const { user } = useAuth();
  const [lastSubmission, setLastSubmission] = useState<FeedbackSubmission | null>(null);
  const [historyKey, setHistoryKey] = useState(0);

  const history = useMemo(() => {
    void historyKey;
    return user ? listFeedbackForBidder(user.id) : [];
  }, [user, historyKey]);

  if (!user || user.role !== UserRole.BIDDER) {
    return (
      <PageHeader
        title="Feedback"
        description="This page is for bidders only."
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Feedback"
        description="Tell admins about bugs, workflow pain points, or ideas — attach files when helpful."
      />

      {lastSubmission && (
        <FeedbackSuccessBanner
          submission={lastSubmission}
          onDismiss={() => setLastSubmission(null)}
        />
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex gap-3 p-4">
            <MessageSquarePlus className="h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium text-content">Rich details</p>
              <p className="text-xs text-content-muted">
                Format text, lists, and links so admins understand context quickly.
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex gap-3 p-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium text-content">File attachments</p>
              <p className="text-xs text-content-muted">
                Upload screenshots, exports, or documents up to 10 MB each.
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex gap-3 p-4">
            <Bell className="h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium text-content">Admin alerts (soon)</p>
              <p className="text-xs text-content-muted">
                Submissions will notify admins automatically once the API is live.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <FeedbackForm
          user={user}
          onSubmitted={(submission) => {
            setLastSubmission(submission);
            setHistoryKey((k) => k + 1);
          }}
        />
        <FeedbackHistory items={history} />
      </div>
    </>
  );
}
