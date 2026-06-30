"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { isManagerLike } from "@/lib/auth/scope";
import { fetchReminderTasks } from "@/lib/api/scheduled-tasks";
import { useScheduleReminders } from "@/components/schedule/use-schedule-reminders";
import type { ScheduledTaskRecord } from "@/types/scheduled-tasks";

const POLL_INTERVAL_MS = 60_000;

export function ScheduleRemindersRunner() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<ScheduledTaskRecord[]>([]);
  const isOrgView = user ? isManagerLike(user.role) : false;

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    async function load() {
      try {
        const result = await fetchReminderTasks();
        if (!cancelled) setTasks(result.tasks);
      } catch {
        // Ignore polling errors; next tick will retry.
      }
    }

    void load();
    const intervalId = window.setInterval(() => void load(), POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [user]);

  useScheduleReminders(tasks, {
    userId: user?.id ?? "",
    isOrgView,
  });

  return null;
}
