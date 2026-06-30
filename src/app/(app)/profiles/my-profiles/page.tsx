"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { canApplyForJobs } from "@/lib/auth/scope";
import { fetchMyAssignedProfiles } from "@/lib/api/profiles";
import { ApiRequestError } from "@/lib/api/client";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/types";

export default function MyProfilesPage() {
  const { user } = useAuth();
  const canView = user ? canApplyForJobs(user.role) : false;
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyAssignedProfiles();
      setProfiles(data);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Could not load profiles";
      setError(message);
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canView) {
      void loadProfiles();
    }
  }, [canView, loadProfiles]);

  if (!user || !canView) {
    return (
      <PageHeader
        title="My Profiles"
        description="This page is for team members who submit applications."
      />
    );
  }

  return (
    <>
      <PageHeader
        title="My Profiles"
        description="Profiles assigned to you for submitting applications. Each job in the pool is tagged per profile."
      />

      {error && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-content-muted">Loading your profiles…</p>
      ) : profiles.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-content-muted">
            No profiles are assigned to your account yet. Ask your manager to assign
            profiles in Assignments.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {profiles.map((profile) => (
            <Card key={profile.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-content">{profile.displayName}</h3>
                  <p className="mt-0.5 text-sm text-content-muted">{profile.title}</p>
                </div>
                <StatusBadge status={profile.status} />
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.summary ? (
                  <p className="text-sm leading-relaxed text-content-muted">
                    {profile.summary}
                  </p>
                ) : null}
                {profile.skills.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-content-subtle">
                      Skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.skills.map((skill) => (
                        <Badge key={skill} tone="blue">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-surface-muted p-3 text-sm">
                  <Stat label="Applications" value={profile.stats.totalApplications} />
                  <Stat label="Active" value={profile.stats.activeApplications} />
                  <Stat label="Interviews" value={profile.stats.interviews} />
                  <Stat label="Wins" value={profile.stats.wins} />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href={`/profiles/my-profiles/${profile.id}/work-history`}>
                    <Button variant="secondary" size="sm">
                      Edit resume background
                    </Button>
                  </Link>
                  <Link href="/jobs">
                    <Button size="sm">View applications pool</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {profiles.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <h3 className="font-semibold text-content">How multi-profile applying works</h3>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-content-muted">
            <p>
              You work with {profiles.length} profile{profiles.length === 1 ? "" : "s"}.
              On the Applications page, each job shows which of your profiles can apply
              (green) or is skipped (grey).
            </p>
            <p>
              Filter by profile to focus on jobs eligible for a specific engineer identity.
              The same job may be eligible for one profile and skipped for another — for
              example when skills do not match or that profile already applied.
            </p>
          </CardContent>
        </Card>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-content-muted">{label}</p>
      <p className="font-semibold text-content">{value}</p>
    </div>
  );
}
