"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike } from "@/lib/auth/scope";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const { user } = useAuth();
  const orgWide = user ? isAdminLike(user.role) : false;

  return (
    <>
      <PageHeader
        title="Settings"
        description={
          orgWide
            ? "Organization-wide configuration for the agency."
            : "Preferences for your team."
        }
      />

      {orgWide ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Organization</h3>
              <p className="text-sm text-content-muted">
                Agency identity and defaults used across all teams.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                  Agency name
                </label>
                <input
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                  defaultValue="Acme Agency"
                />
              </div>
              <Button>Save</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="font-semibold text-content">Application rules</h3>
              <p className="text-sm text-content-muted">
                Global pipeline rules applied to every team.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                  Job claim TTL (hours)
                </label>
                <input
                  type="number"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                  defaultValue={24}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                  Max active interviews per profile
                </label>
                <input
                  type="number"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                  defaultValue={1}
                />
              </div>
              <Button>Save rules</Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <h3 className="font-semibold text-content">Integrations</h3>
              <p className="text-sm text-content-muted">
                Scraper feeds and external job sources are managed separately.
              </p>
            </CardHeader>
            <CardContent>
              <Link href="/job-sources">
                <Button variant="secondary" size="sm">
                  Open job sources
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="max-w-xl">
          <CardHeader>
            <h3 className="font-semibold text-content">Team preferences</h3>
            <p className="text-sm text-content-muted">
              Settings that apply only to {user?.teamName ?? "your team"}.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Default reporting period
              </label>
              <select className="field-select w-full">
                <option>This month</option>
                <option>This week</option>
                <option>Last 3 months</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-content-secondary">
                Interview reminder lead time (hours)
              </label>
              <input
                type="number"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                defaultValue={2}
              />
            </div>
            <Button>Save preferences</Button>
          </CardContent>
        </Card>
      )}
    </>
  );
}
