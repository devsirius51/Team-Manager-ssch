"use client";

import { useEffect, useRef } from "react";
import { formatCalendarTime } from "@/components/applications/interview-calendar-utils";
import type { ScheduledTaskRecord } from "@/types/scheduled-tasks";

const REMINDER_STORAGE_PREFIX = "schedule-reminded:";
const POLL_INTERVAL_MS = 60_000;
const SW_PATH = "/schedule-reminder-sw.js";

interface ScheduleReminderOptions {
  userId: string;
  isOrgView: boolean;
}

function getReminderKey(userId: string, taskId: string, scheduledAt: string) {
  return `${REMINDER_STORAGE_PREFIX}${userId}:${taskId}:${scheduledAt}`;
}

function wasReminded(userId: string, task: ScheduledTaskRecord) {
  if (typeof window === "undefined" || !userId) return true;
  return window.localStorage.getItem(getReminderKey(userId, task.id, task.scheduledAt)) === "1";
}

function markReminded(userId: string, task: ScheduledTaskRecord) {
  window.localStorage.setItem(getReminderKey(userId, task.id, task.scheduledAt), "1");
}

async function ensureServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register(SW_PATH);
  } catch {
    return null;
  }
}

function showReminder(
  task: ScheduledTaskRecord,
  viewerId: string,
  isOrgView: boolean,
) {
  const isAssignee = task.assigneeId === viewerId;
  const showAsAdmin = isOrgView && !isAssignee;

  const title = showAsAdmin
    ? `Upcoming: ${task.assigneeName}`
    : `Upcoming: ${task.title}`;
  const timeLabel = formatCalendarTime(task.scheduledAt, task.timezone);
  const body = showAsAdmin
    ? `${task.title} · starts at ${timeLabel}`
    : `Starts at ${timeLabel}`;
  const tag = showAsAdmin ? `admin-${task.id}` : task.id;

  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: "SHOW_REMINDER",
        title,
        body,
        tag,
      });
      return;
    }

    new Notification(title, {
      body,
      tag,
      icon: "/favicon.ico",
    });
  }
}

function shouldRemindNow(
  task: ScheduledTaskRecord,
  now: number,
  viewerId: string,
  isOrgView: boolean,
) {
  if (task.status !== "pending") return false;
  if (!viewerId) return false;
  if (wasReminded(viewerId, task)) return false;

  const isAssignee = task.assigneeId === viewerId;
  if (!isAssignee && !isOrgView) return false;

  const scheduledMs = new Date(task.scheduledAt).getTime();
  const remindAt = scheduledMs - task.remindMinutesBefore * 60_000;
  return now >= remindAt && now < scheduledMs;
}

export function useScheduleReminders(
  tasks: ScheduledTaskRecord[],
  options: ScheduleReminderOptions,
) {
  const tasksRef = useRef(tasks);
  const optionsRef = useRef(options);
  tasksRef.current = tasks;
  optionsRef.current = options;

  useEffect(() => {
    if (typeof window === "undefined") return;

    void ensureServiceWorker();

    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }

    function tick() {
      const now = Date.now();
      const { userId, isOrgView } = optionsRef.current;

      for (const task of tasksRef.current) {
        if (!shouldRemindNow(task, now, userId, isOrgView)) continue;
        showReminder(task, userId, isOrgView);
        markReminded(userId, task);
      }
    }

    tick();
    const interval = window.setInterval(tick, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);
}
