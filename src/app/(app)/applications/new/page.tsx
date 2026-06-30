"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { mockProfiles } from "@/lib/mock/data";
import { useJobLinks } from "@/modules/job-links/job-links-context";
import { isJobLinkEligible } from "@/modules/job-links";
import { JobStatus } from "@/types";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function NewApplicationForm() {
  const searchParams = useSearchParams();
  const { listJobLinks } = useJobLinks();
  const eligibleJobs = listJobLinks().filter(
    (j) =>
      isJobLinkEligible(j) &&
      (j.status === JobStatus.AVAILABLE ||
        j.status === JobStatus.CLAIMED ||
        j.status === JobStatus.NEW),
  );
  const preselectedJobId = searchParams.get("jobId");
  const preselectedJob = preselectedJobId
    ? eligibleJobs.find((j) => j.id === preselectedJobId)
    : null;

  return (
    <Card>
      <CardHeader>
        <h3 className="font-semibold text-content">Application form</h3>
        <p className="text-sm text-content-muted">
          Mock UI — submission will connect to the Next.js API + Supabase later.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-content-secondary">
            Job
          </label>
          <select
            className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            defaultValue={preselectedJob?.id ?? ""}
          >
            <option value="">Select a job...</option>
            {eligibleJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.role} — {job.company}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-content-secondary">
            Profile
          </label>
          <select className="w-full rounded-lg border border-border px-3 py-2 text-sm">
            <option value="">Select a profile...</option>
            {mockProfiles
              .filter((p) => p.status === "active")
              .map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.displayName} — {profile.title}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-content-secondary">
            Note (optional)
          </label>
          <textarea
            rows={3}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            placeholder="Any context for the manager..."
          />
        </div>

        <div className="flex gap-2 pt-2">
          <Button>Submit application</Button>
          <Link href="/jobs">
            <Button variant="secondary">Browse job pool</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function NewApplicationPage() {
  return (
    <>
      <PageHeader
        title="New application"
        description="Select a job and profile to submit an application."
      />
      <Suspense
        fallback={
          <div className="flex h-40 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
          </div>
        }
      >
        <NewApplicationForm />
      </Suspense>
    </>
  );
}
