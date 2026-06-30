"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TechStackCellProps {
  stack: string[];
  maxVisible?: number;
  /** When filtering by skill, highlight the matching tag among others */
  highlightedSkill?: string | "all";
  className?: string;
}

export function TechStackCell({
  stack,
  maxVisible = 2,
  highlightedSkill,
  className,
}: TechStackCellProps) {
  if (stack.length === 0) {
    return <span className="text-xs text-content-subtle">—</span>;
  }

  const isMultiSkill = stack.length > 1;
  const visible = isMultiSkill ? stack : stack.slice(0, maxVisible);
  const hiddenCount = isMultiSkill ? 0 : stack.length - visible.length;

  function isHighlighted(tech: string) {
    if (!highlightedSkill || highlightedSkill === "all") return false;
    return tech.toLowerCase() === highlightedSkill.toLowerCase();
  }

  return (
    <div
      className={cn(
        "group relative",
        isMultiSkill ? "max-w-[220px]" : "inline-block max-w-[180px]",
        className,
      )}
    >
      {isMultiSkill ? (
        <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-content-muted">
          Multi-skill
        </p>
      ) : null}

      <div className={cn("flex gap-1", isMultiSkill ? "flex-wrap" : "flex-nowrap items-center")}>
        {visible.map((tech) => (
          <Badge
            key={tech}
            tone={isHighlighted(tech) ? "green" : "blue"}
            className={cn(
              "text-[10px]",
              isMultiSkill ? "whitespace-nowrap" : "truncate",
              isHighlighted(tech) && "ring-1 ring-emerald-500/40",
            )}
          >
            {tech}
          </Badge>
        ))}
        {hiddenCount > 0 ? (
          <Badge tone="default" className="text-[10px]">
            +{hiddenCount}
          </Badge>
        ) : null}
      </div>

      {!isMultiSkill && stack.length > maxVisible ? (
        <div
          role="tooltip"
          className="pointer-events-none invisible absolute left-0 top-full z-30 mt-1 min-w-[160px] max-w-[260px] rounded-lg border border-border bg-surface-elevated p-2 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100"
        >
          <div className="flex flex-wrap gap-1">
            {stack.map((tech) => (
              <Badge key={tech} tone="blue" className="text-[10px]">
                {tech}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
