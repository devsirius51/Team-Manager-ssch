"use client";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { RouteGuard } from "@/components/auth/route-guard";
import { ScheduleRemindersRunner } from "@/components/schedule/schedule-reminders-runner";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <RouteGuard>
      <ScheduleRemindersRunner />
      <div className="flex min-h-screen bg-surface">
        <AppSidebar />
        <main className="flex-1 overflow-auto">
          <div className="sticky top-0 z-30 flex justify-end border-b border-border bg-surface/80 px-4 py-3 backdrop-blur-sm lg:hidden">
            <ThemeToggle />
          </div>
          <div className="mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-4 lg:px-5 lg:py-5">
            {children}
          </div>
        </main>
      </div>
    </RouteGuard>
  );
}
