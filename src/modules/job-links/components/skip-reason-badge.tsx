import { Badge } from "@/components/ui/badge";
import { getSkipReasonTone } from "@/modules/job-links/skip-reasons/catalog";
import { useJobLinks } from "@/modules/job-links/job-links-context";

export function SkipReasonBadge({ reasonId }: { reasonId: string }) {
  const { getSkipReasonLabel } = useJobLinks();
  const tone = getSkipReasonTone(reasonId);
  return (
    <Badge tone={tone} className="font-medium">
      {getSkipReasonLabel(reasonId)}
    </Badge>
  );
}

export function SkipReasonBadgeStatic({
  reasonId,
  label,
}: {
  reasonId: string;
  label: string;
}) {
  const tone = getSkipReasonTone(reasonId);
  return (
    <Badge tone={tone} className="font-medium">
      {label}
    </Badge>
  );
}

export function EligibleBadge() {
  return (
    <Badge tone="green" className="font-medium">
      Eligible
    </Badge>
  );
}
