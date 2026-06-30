import { Badge } from "@/components/ui/badge";
import { WorkMode } from "@/modules/job-links/types";

const config: Record<
  WorkMode,
  { label: string; tone: "green" | "yellow" | "blue" }
> = {
  [WorkMode.REMOTE]: { label: "Remote", tone: "green" },
  [WorkMode.ONSITE]: { label: "On-site", tone: "yellow" },
  [WorkMode.HYBRID]: { label: "Hybrid", tone: "blue" },
};

export function WorkModeBadge({ mode }: { mode: WorkMode }) {
  const { label, tone } = config[mode];
  return (
    <Badge tone={tone} className="font-semibold">
      {label}
    </Badge>
  );
}

export function workModeLabel(mode: WorkMode) {
  return config[mode].label;
}
