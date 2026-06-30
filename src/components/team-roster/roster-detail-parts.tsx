import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RosterDetailBackLink({
  href = "/team-roster",
  label = "Back to team roster",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <Link href={href} className="mb-4 inline-block">
      <Button variant="ghost" size="sm" className="gap-1.5 px-2">
        <ArrowLeft className="h-4 w-4" />
        {label}
      </Button>
    </Link>
  );
}

export function DetailField({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-content-subtle">
        {label}
      </p>
      {children ?? (
        <p className="mt-1 text-sm font-medium text-content">{value ?? "—"}</p>
      )}
    </div>
  );
}

export function ManagerNotesBlock({ notes }: { notes: string }) {
  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
        Manager notes
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-content-secondary">{notes}</p>
    </div>
  );
}
