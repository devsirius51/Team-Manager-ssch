"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { JobApplyWorkspace } from "@/components/jobs/job-apply-workspace";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { fetchJobApplyContext } from "@/lib/api/jobs";
import { ApiRequestError } from "@/lib/api/client";
import { postApplyContextToExtension } from "@/lib/extension/apply-context";
import { jobApplyPageHref } from "@/modules/job-links/job-apply-routes";
import { jobPoolPageHref, readJobPoolStateFromUrl } from "@/modules/job-links/job-pool-url-filters";
import { Profile, ProfileStatus } from "@/types";
import type { JobPoolProfile } from "@/types/jobs-pool";

function toTableProfile(profile: JobPoolProfile): Profile {
  return {
    id: profile.id,
    providerId: "",
    providerName: "",
    displayName: profile.displayName,
    title: profile.title,
    summary: "",
    skills: [],
    status: profile.status,
    projectCount: 0,
    stats: {
      totalApplications: 0,
      activeApplications: 0,
      interviews: 0,
      wins: 0,
    },
  };
}

export default function JobApplyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: jobId } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const profileId = searchParams.get("profileId")?.trim() ?? "";
  const poolReturn = useMemo(
    () => readJobPoolStateFromUrl(searchParams),
    [searchParams],
  );
  const applyContext = useMemo(
    () => ({
      skill: poolReturn.filters.skill,
      search: poolReturn.filters.search,
      page: poolReturn.page,
      pageSize: poolReturn.pageSize,
    }),
    [poolReturn],
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [context, setContext] = useState<Awaited<ReturnType<typeof fetchJobApplyContext>> | null>(
    null,
  );

  const loadContext = useCallback(async () => {
    if (!profileId) {
      setLoading(false);
      setError("Select a profile in the job pool, then open a role from the table.");
      setContext(null);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await fetchJobApplyContext(jobId, profileId);
      setContext(data);
      const profile = data.profiles.find((item) => item.id === profileId);
      postApplyContextToExtension({
        jobId: data.job.id,
        profileId,
        jobTitle: data.job.role,
        company: data.job.company,
        profileName: profile?.displayName ?? profileId,
        jobUrl: data.job.url,
      });
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load apply workspace";
      setError(message);
      setContext(null);
    } finally {
      setLoading(false);
    }
  }, [jobId, profileId]);

  useEffect(() => {
    void loadContext();
  }, [loadContext]);

  const profiles = useMemo(
    () => (context?.profiles ?? []).map(toTableProfile),
    [context?.profiles],
  );

  const backHref = jobPoolPageHref({
    profileId: profileId || undefined,
    skill: poolReturn.filters.skill,
    search: poolReturn.filters.search,
    page: poolReturn.page,
    pageSize: poolReturn.pageSize,
  });

  if (!profileId) {
    return (
      <>
        <PageHeader title="Apply to job" description="A bench profile is required." />
        <div className="rounded-lg border border-border bg-surface-elevated p-6">
          <p className="text-sm text-content-muted">
            Open the job pool, pick a profile filter, then click a role or Resume to start
            applying.
          </p>
          <Link href="/jobs" className="mt-4 inline-block">
            <Button type="button">Go to job pool</Button>
          </Link>
        </div>
      </>
    );
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Apply to job" description="Loading workspace…" />
        <p className="text-sm text-content-muted">Loading job and profile…</p>
      </>
    );
  }

  if (error || !context) {
    return (
      <>
        <PageHeader title="Apply to job" description="Could not open this job." />
        <div className="rounded-lg border border-border bg-surface-elevated p-6">
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error || "Job not found"}
          </p>
          <Link href={backHref} className="mt-4 inline-block">
            <Button type="button" variant="secondary">
              Back to job pool
            </Button>
          </Link>
        </div>
      </>
    );
  }

  if (context.profileId !== profileId) {
    return null;
  }

  const profileOptions = context.profiles.filter(
    (profile) => profile.status === ProfileStatus.ACTIVE,
  );

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      {profileOptions.length > 1 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-content-muted">Profile:</span>
          {profileOptions.map((profile) => (
            <Link
              key={profile.id}
              href={jobApplyPageHref(jobId, profile.id, applyContext)}
              className={
                profile.id === profileId
                  ? "rounded-md bg-primary-muted px-2 py-1 font-medium text-primary"
                  : "rounded-md px-2 py-1 text-content-muted hover:bg-surface-muted hover:text-content"
              }
            >
              {profile.displayName}
            </Link>
          ))}
        </div>
      ) : null}

      <JobApplyWorkspace
        job={context.job}
        profileId={context.profileId}
        profiles={profiles}
        applyStatus={context.applyStatus}
        initialJobDescription={context.savedJobDescription ?? undefined}
        backHref={backHref}
        onApplied={() => {
          void loadContext();
          router.refresh();
        }}
        onApplyStatusChange={() => {
          void loadContext();
          router.refresh();
        }}
        className="flex-1"
      />
    </div>
  );
}
