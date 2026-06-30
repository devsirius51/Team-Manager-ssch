import {
  FeedbackDraftInput,
  FeedbackSubmission,
} from "@/modules/feedback/types";

const STORAGE_KEY = "agency-bidder-feedback";

function loadAll(): FeedbackSubmission[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FeedbackSubmission[]) : [];
  } catch {
    return [];
  }
}

function saveAll(items: FeedbackSubmission[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function newId() {
  return `fb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function submitFeedback(
  bidder: { id: string; name: string; email: string },
  input: FeedbackDraftInput,
): FeedbackSubmission {
  const submission: FeedbackSubmission = {
    id: newId(),
    bidderId: bidder.id,
    bidderName: bidder.name,
    bidderEmail: bidder.email,
    ...input,
    status: "submitted",
    createdAt: new Date().toISOString(),
  };

  const items = loadAll();
  items.unshift(submission);
  saveAll(items);
  return submission;
}

export function listFeedbackForBidder(bidderId: string): FeedbackSubmission[] {
  return loadAll().filter((item) => item.bidderId === bidderId);
}
