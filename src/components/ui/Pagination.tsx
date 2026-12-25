import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, formatNumber } from "@/lib/format";
import type { Pagination as PaginationMeta } from "@/lib/types";

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  className?: string;
  label?: string;
}

function pageWindow(current: number, total: number): Array<number | "…"> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result: Array<number | "…"> = [];
  let previous = 0;
  for (const page of sorted) {
    if (page - previous > 1) result.push("…");
    result.push(page);
    previous = page;
  }
  return result;
}

export function Pagination({ pagination, onPageChange, className, label = "items" }: PaginationProps) {
  const { page, totalPages, total, hasPrevPage, hasNextPage } = pagination;
  if (total === 0) return null;

  const pages = pageWindow(page, totalPages);
  const from = (page - 1) * pagination.limit + 1;
  const to = Math.min(page * pagination.limit, total);

  return (
    <nav aria-label="Pagination" className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      <p className="text-[13px] text-muted">
        Showing <span className="font-semibold text-ink">{formatNumber(from)}</span>–
        <span className="font-semibold text-ink">{formatNumber(to)}</span> of{" "}
        <span className="font-semibold text-ink">{formatNumber(total)}</span> {label}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPrevPage}
          aria-label="Previous page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-ink transition hover:border-forest hover:text-forest disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((item, index) =>
          item === "…" ? (
            <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-muted">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "h-9 min-w-9 rounded-full px-3 text-sm font-semibold transition",
                item === page ? "bg-forest text-ivory shadow-paper" : "border border-transparent text-ink/75 hover:border-line hover:bg-paper",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNextPage}
          aria-label="Next page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-ink transition hover:border-forest hover:text-forest disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
