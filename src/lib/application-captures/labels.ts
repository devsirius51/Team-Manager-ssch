import type { ApplicationCaptureType } from "@/types/application-captures";

export function captureTypeLabel(
  type: ApplicationCaptureType,
  options?: { stepNumber?: number },
): string {
  switch (type) {
    case "confirmation":
      return "After submit";
    case "pre_submit":
      return "Before submit";
    case "step":
      return options?.stepNumber != null
        ? `Step ${options.stepNumber}`
        : "Application step";
    default:
      return type;
  }
}

/** Chronological labels for a list of captures (numbers repeated step types). */
export function labelCapturesInOrder(
  captures: { id: string; captureType: ApplicationCaptureType; capturedAt: string }[],
): Map<string, string> {
  const sorted = [...captures].sort((a, b) =>
    a.capturedAt.localeCompare(b.capturedAt),
  );
  const labels = new Map<string, string>();
  let stepCount = 0;

  for (const capture of sorted) {
    if (capture.captureType === "step") {
      stepCount += 1;
      labels.set(capture.id, captureTypeLabel("step", { stepNumber: stepCount }));
    } else {
      labels.set(capture.id, captureTypeLabel(capture.captureType));
    }
  }

  return labels;
}
