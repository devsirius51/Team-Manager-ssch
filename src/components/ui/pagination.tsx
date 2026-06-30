import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  className?: string;
  variant?: "top" | "bottom";
  rowsPerPageOptions?: readonly number[];
  onRowsPerPageChange?: (limit: number) => void;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  className,
  variant = "bottom",
  rowsPerPageOptions,
  onRowsPerPageChange,
}: PaginationProps) {
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-2 bg-surface-muted px-3 py-2 sm:flex-row",
        variant === "top" ? "border-b border-border" : "border-t border-border",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs text-content-muted sm:text-sm">
          Showing <span className="font-medium text-content-secondary">{start}</span>–
          <span className="font-medium text-content-secondary">{end}</span> of{" "}
          <span className="font-medium text-content-secondary">{total}</span>
        </p>
        {rowsPerPageOptions && onRowsPerPageChange && (
          <label className="flex items-center gap-2 text-xs text-content-muted sm:text-sm">
            Rows per page
            <select
              value={limit}
              onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
              className="field-select py-1 text-xs"
            >
              {rowsPerPageOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <span className="text-xs text-content-muted sm:text-sm">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
