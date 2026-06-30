"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { mockProfiles } from "@/lib/mock/data";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function MyProfilePage() {
  const { user } = useAuth();
  const profile = mockProfiles.find((p) => p.providerId === user?.id);

  if (!profile) {
    return (
      <PageHeader
        title="My Profile"
        description="No profile is linked to your account yet."
      />
    );
  }

  return (
    <>
      <PageHeader
        title="My Profile"
        description="Manage your resume, skills, and availability."
        action={<Button>Save changes</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h3 className="font-semibold text-content">Profile details</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Display name
              </label>
              <input
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={profile.displayName}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Title
              </label>
              <input
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={profile.title}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Summary
              </label>
              <textarea
                rows={4}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={profile.summary}
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-content-secondary">Skills</p>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <Badge key={skill} tone="blue">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="font-semibold text-content">Availability</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <StatusBadge status={profile.status} />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Status
              </label>
              <select
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={profile.status}
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <Button variant="secondary" className="w-full">
              Upload resume (PDF)
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
