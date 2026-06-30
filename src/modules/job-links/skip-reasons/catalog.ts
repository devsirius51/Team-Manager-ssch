import { NotApplyingReason } from "@/types";
import { SkipReasonOption } from "@/modules/job-links/skip-reasons/types";
import { EXPLICIT_ELIGIBLE_VALUE } from "@/modules/job-links/skip-reasons/types";

export const SYSTEM_SKIP_REASONS: SkipReasonOption[] = [
  { id: NotApplyingReason.ONSITE, label: "On-site", isSystem: true },
  { id: NotApplyingReason.HYBRID, label: "Hybrid", isSystem: true },
  { id: NotApplyingReason.EXPIRED, label: "Expired", isSystem: true },
  { id: NotApplyingReason.ALREADY_APPLIED, label: "Already applied", isSystem: true },
  {
    id: NotApplyingReason.NO_MATCHING_PROFILE,
    label: "No matching profile",
    isSystem: true,
  },
];

const CUSTOM_REASONS_KEY = "agency-custom-skip-reasons";

function slugify(label: string) {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function loadCustomReasons(): SkipReasonOption[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_REASONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SkipReasonOption[];
    return parsed.filter((r) => r.id && r.label && !r.isSystem);
  } catch {
    return [];
  }
}

function saveCustomReasons(reasons: SkipReasonOption[]) {
  localStorage.setItem(CUSTOM_REASONS_KEY, JSON.stringify(reasons));
}

export function getAllSkipReasons(): SkipReasonOption[] {
  const custom = loadCustomReasons();
  return [...SYSTEM_SKIP_REASONS, ...custom];
}

export function getSkipReasonLabel(
  reasonId: string,
  catalog = getAllSkipReasons(),
): string {
  if (reasonId === EXPLICIT_ELIGIBLE_VALUE) return "Eligible";
  return catalog.find((r) => r.id === reasonId)?.label ?? reasonId.replace(/_/g, " ");
}

export function addCustomSkipReason(label: string): SkipReasonOption {
  const trimmed = label.trim();
  if (!trimmed) throw new Error("Reason label is required");

  const catalog = getAllSkipReasons();
  const existing = catalog.find(
    (r) => r.label.toLowerCase() === trimmed.toLowerCase(),
  );
  if (existing) return existing;

  let id = `custom_${slugify(trimmed)}`;
  let suffix = 2;
  while (catalog.some((r) => r.id === id)) {
    id = `custom_${slugify(trimmed)}_${suffix++}`;
  }

  const next: SkipReasonOption = { id, label: trimmed, isSystem: false };
  const custom = loadCustomReasons();
  saveCustomReasons([...custom, next]);
  return next;
}

export function getSkipReasonTone(
  reasonId: string,
): "yellow" | "red" | "default" | "purple" {
  const tones: Record<string, "yellow" | "red" | "default" | "purple"> = {
    onsite: "yellow",
    hybrid: "yellow",
    expired: "red",
    already_applied: "purple",
    no_matching_profile: "default",
  };
  if (reasonId.startsWith("custom_")) return "default";
  return tones[reasonId] ?? "default";
}
