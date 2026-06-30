"use client";

import { useCallback, useEffect, useState } from "react";
import { ResumeGeneratorWorkspace } from "@/components/resumes/resume-generator-workspace";
import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
import { fetchMyAssignedProfiles } from "@/lib/api/profiles";
import { ApiRequestError } from "@/lib/api/client";
import { PageHeader } from "@/components/ui/page-header";
import type { Profile } from "@/types";

export default function GenerateResumePage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [error, setError] = useState("");

  const loadProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    setError("");
    try {
      const data = await fetchMyAssignedProfiles();
      setProfiles(data);
      if (data.length === 1) {
        setProfileId(data[0].id);
      }
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load profiles";
      setError(message);
      setProfiles([]);
    } finally {
      setLoadingProfiles(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  return (
    <>
      <PageHeader
        title="Resume generator"
        description={
          user && isManagerLike(user.role)
            ? "Paste a job description and generate a tailored PDF resume for any bench profile."
            : "Paste a job description and generate a tailored PDF resume for an assigned bench profile."
        }
      />

      {error ? (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <ResumeGeneratorWorkspace
        profiles={profiles}
        profileId={profileId}
        onProfileIdChange={setProfileId}
        jobDescription={jobDescription}
        onJobDescriptionChange={setJobDescription}
        loadingProfiles={loadingProfiles}
      />

      {!loadingProfiles && profiles.length === 0 ? (
        <p className="mt-4 text-sm text-content-muted">
          {user && isManagerLike(user.role)
            ? "No active bench profiles found. Add profiles under Bench profiles first."
            : `No bench profiles are assigned to ${user?.firstName ?? "you"} yet. Ask a manager to assign profiles before generating resumes.`}
        </p>
      ) : null}
    </>
  );
}
