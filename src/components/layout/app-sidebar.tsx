"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useAuth } from "@/lib/auth/auth-context";
import { isAdminLike } from "@/lib/auth/scope";
import { getNavForRole, getNavItemLabel } from "@/lib/navigation";
import { cn, roleLabel } from "@/lib/utils";

export function AppSidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const nav = getNavForRole(user.role);

  const activeHref =
    nav
      .filter(
        (item) =>
          pathname === item.href || pathname.startsWith(`${item.href}/`),
      )
      .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? "";

  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-text">
      <div className="border-b border-sidebar-border px-5 py-5">
        <p className="text-lg font-semibold text-white">Agency Hub</p>
        <p className="mt-1 text-xs text-sidebar-text/60">Management Platform</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {nav.map((item) => {
          const active = item.href === activeHref;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-white"
                  : "text-sidebar-text hover:bg-surface-elevated/5 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {getNavItemLabel(item, user.role)}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="rounded-lg bg-surface-elevated/5 px-3 py-3">
          {isAdminLike(user.role) ? (
            <Link
              href="/account"
              onClick={() => setMobileOpen(false)}
              className="block rounded-md transition-colors hover:bg-surface-elevated/10"
            >
              <p className="truncate text-sm font-medium text-white">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-sidebar-text/60">{user.email}</p>
              <p className="mt-1 text-xs text-primary">{roleLabel(user.role)}</p>
            </Link>
          ) : (
            <>
              <p className="truncate text-sm font-medium text-white">
                {user.firstName} {user.lastName}
              </p>
              <p className="truncate text-xs text-sidebar-text/60">{user.email}</p>
              <p className="mt-1 text-xs text-primary">{roleLabel(user.role)}</p>
            </>
          )}
        </div>
        <div className="mt-3 space-y-1">
          <ThemeToggle variant="sidebar" />
          <button
            onClick={() => void logout()}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-text transition-colors hover:bg-surface-elevated/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <button
        className="fixed left-4 top-4 z-50 rounded-lg bg-sidebar p-2 text-white lg:hidden"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {sidebar}
      </div>
    </>
  );
}
