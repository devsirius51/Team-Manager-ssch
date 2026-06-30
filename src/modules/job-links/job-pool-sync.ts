"use client";

import { useEffect, useRef } from "react";
import type { ProfileApplyStatus } from "@/modules/job-links/apply-status";

const CHANNEL_NAME = "team-management-job-pool";
const STORAGE_KEY = "team-management-job-pool-sync";

export interface JobPoolSyncMessage {
  jobId: string;
  profileId: string;
  applyStatus?: ProfileApplyStatus;
  at: number;
}

/** Tell other open job-pool tabs to refresh (apply page, parallel tabs, etc.). */
export function notifyJobPoolChanged(detail: {
  jobId: string;
  profileId: string;
  applyStatus?: ProfileApplyStatus;
}) {
  if (typeof window === "undefined") return;

  const message: JobPoolSyncMessage = {
    ...detail,
    at: Date.now(),
  };

  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(message);
    channel.close();
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
  } catch {
    // Ignore private mode / quota errors — BroadcastChannel may still work.
  }
}

export function subscribeJobPoolSync(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const channel =
    "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL_NAME) : null;

  const onMessage = () => listener();
  channel?.addEventListener("message", onMessage);

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);

  return () => {
    channel?.removeEventListener("message", onMessage);
    channel?.close();
    window.removeEventListener("storage", onStorage);
  };
}

/** Refetch the job pool when another tab updates profile apply status or this tab is refocused. */
export function useJobPoolSync(onSync: () => void) {
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  useEffect(() => {
    const runSync = () => {
      onSyncRef.current();
    };

    const unsubscribe = subscribeJobPoolSync(runSync);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        runSync();
      }
    };

    window.addEventListener("focus", runSync);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      unsubscribe();
      window.removeEventListener("focus", runSync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
}
