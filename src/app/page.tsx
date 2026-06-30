"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getDefaultRouteForRole } from "@/lib/navigation";
import { useAuth } from "@/lib/auth/auth-context";

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    router.replace(user ? getDefaultRouteForRole(user.role) : "/login");
  }, [user, isLoading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
    </div>
  );
}
