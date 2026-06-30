"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike } from "@/lib/auth/scope";
import { AccountPasswordCard } from "@/components/account/change-password-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { roleLabel } from "@/lib/utils";
import { UserRole } from "@/types";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AccountPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || !user) return;
    if (!isAdminLike(user.role)) {
      router.replace("/dashboard");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (!isAdminLike(user.role)) {
    return null;
  }

  return (
    <>
      <PageHeader
        title="My account"
        description="Your login details and security settings."
      />

      <div className="space-y-6">
        <Card className="max-w-xl">
          <CardHeader>
            <h3 className="font-semibold text-content">Profile</h3>
            <p className="text-sm text-content-muted">
              Account information tied to your admin login.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-content-muted">Name</p>
              <p className="font-medium text-content">
                {user.firstName} {user.lastName}
              </p>
            </div>
            <div>
              <p className="text-content-muted">Email</p>
              <p className="font-medium text-content">{user.email}</p>
            </div>
            <div>
              <p className="text-content-muted">Role</p>
              <p className="font-medium text-content">{roleLabel(user.role)}</p>
            </div>
            {user.role === UserRole.ADMIN && user.teamName ? (
              <div>
                <p className="text-content-muted">Team</p>
                <p className="font-medium text-content">{user.teamName}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <AccountPasswordCard />
      </div>
    </>
  );
}
