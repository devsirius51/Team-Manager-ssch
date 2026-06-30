"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import {
  fetchCandidateProfile,
  replaceProfileEducation,
  replaceProfileExperiences,
} from "@/lib/api/candidate-profiles";
import { ApiRequestError } from "@/lib/api/client";
import {
  educationToFormRows,
  formRowsToEducationInputs,
  ProfileEducationEditor,
  type EducationFormRow,
} from "@/components/bench-profiles/profile-education-editor";
import {
  experiencesToFormRows,
  formRowsToExperienceInputs,
  ProfileWorkExperienceEditor,
  type WorkExperienceFormRow,
} from "@/components/bench-profiles/profile-work-experience-editor";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ProfileWorkHistoryPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const profileId = params.id;

  const [displayName, setDisplayName] = useState("");
  const [title, setTitle] = useState("");
  const [experienceRows, setExperienceRows] = useState<WorkExperienceFormRow[]>([]);
  const [educationRows, setEducationRows] = useState<EducationFormRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCandidateProfile(profileId);
      setDisplayName(data.profile.displayName);
      setTitle(data.profile.title);
      setExperienceRows(experiencesToFormRows(data.profile.experiences ?? []));
      setEducationRows(educationToFormRows(data.profile.education ?? []));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await Promise.all([
        replaceProfileExperiences(
          profileId,
          formRowsToExperienceInputs(experienceRows),
        ),
        replaceProfileEducation(
          profileId,
          formRowsToEducationInputs(educationRows),
        ),
      ]);
      setSuccess("Profile background saved.");
      window.setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={displayName ? `Resume background — ${displayName}` : "Resume background"}
        description={
          title
            ? `${title}. Work experience and education drive resume generation.`
            : "Edit work experience and education for resume generation."
        }
        action={
          <Link href="/profiles/my-profiles">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to profiles
            </Button>
          </Link>
        }
      />

      {error ? (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mb-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {success}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-content-muted">Loading…</p>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={(event) => void handleSave(event)} className="space-y-8">
              <ProfileWorkExperienceEditor
                rows={experienceRows}
                onChange={setExperienceRows}
                idPrefix="my-profile-exp"
              />
              <ProfileEducationEditor
                rows={educationRows}
                onChange={setEducationRows}
                idPrefix="my-profile-edu"
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => router.push("/profiles/my-profiles")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </>
  );
}
