"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
import { JobApplicatorView } from "@/app/(app)/jobs/job-applicator-view";
import { ManagerJobsPage } from "@/app/(app)/jobs/manager-jobs-page";

export default function JobLinksPage() {
  const { user } = useAuth();

  if (user && isManagerLike(user.role)) {
    return <ManagerJobsPage />;
  }

  return <JobApplicatorView />;
}
