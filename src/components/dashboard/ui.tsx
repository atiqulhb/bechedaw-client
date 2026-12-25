import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn, monthLabel } from "@/lib/format";

export function PageHeading({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h2 className="font-display text-[26px] font-medium leading-tight tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
        {description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

type StatTone = "forest" | "marigold" | "sky" | "chili" | "neutral";

const STAT_TONES: Record<StatTone, { icon: string; bar: string }> = {
  forest: { icon: "bg-forest-50 text-forest-700 border-forest-100", bar: "bg-forest" },
  marigold: { icon: "bg-marigold-100 text-[#7a5205] border-marigold/30", bar: "bg-marigold" },
  sky: { icon: "bg-sky-100 text-sky border-sky/20", bar: "bg-sky" },
  chili: { icon: "bg-chili-100 text-chili border-chili/20", bar: "bg-chili" },
  neutral: { icon: "bg-sand text-ink/70 border-line", bar: "bg-ink/40" },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "forest",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  className?: string;
}) {
  const palette = STAT_TONES[tone];
  return (
    <div className={cn("card relative overflow-hidden p-4 sm:p-5", className)}>
      <span aria-hidden="true" className={cn("absolute inset-x-0 top-0 h-1", palette.bar)} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
          <p className="mt-1.5 truncate font-display text-[26px] font-semibold leading-none tracking-tight text-ink sm:text-3xl">
            {value}
          </p>
          {hint ? <p className="mt-2 text-[12px] leading-snug text-muted">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border", palette.icon)}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        ) : null}
      </div>
    </div>
  );
}

type ChartRow = Record<string, string | number>;

interface BarChartProps {
  data: ChartRow[];
  valueKey: string;
  labelKey?: string;
  formatValue?: (value: number) => string;
  tone?: "forest" | "marigold" | "sky" | "chili";
  height?: number;
  emptyLabel?: string;
}

const BAR_TONES = {
  forest: "bg-forest group-hover/bar:bg-forest-700",
  marigold: "bg-marigold group-hover/bar:bg-marigold-600",
  sky: "bg-sky group-hover/bar:bg-sky",
  chili: "bg-chili group-hover/bar:bg-chili-600",
} as const;

/** Lightweight CSS bar chart used for the monthly MongoDB aggregation trends. */
export function BarChart({
  data,
  valueKey,
  labelKey = "month",
  formatValue = (value) => String(value),
  tone = "forest",
  height = 168,
  emptyLabel = "No activity in this period yet.",
}: BarChartProps) {
  const values = data.map((row) => Number(row[valueKey] ?? 0));
  const max = Math.max(...values, 0);
  const hasData = values.some((value) => value > 0);

  if (!data.length || !hasData) {
    return (
      <div
        className="dash-grid flex items-center justify-center rounded-xl border border-dashed border-line bg-ivory/60 px-4 text-center text-[13px] text-muted"
        style={{ height }}
      >
        {emptyLabel}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3" style={{ height }} role="img" aria-label="Monthly bar chart">
        {data.map((row, index) => {
          const value = Number(row[valueKey] ?? 0);
          const rawLabel = String(row[labelKey] ?? "");
          const label = rawLabel.includes("-") ? monthLabel(rawLabel) : rawLabel;
          const percent = max > 0 ? Math.max((value / max) * 100, value > 0 ? 4 : 0) : 0;
          return (
            <div key={`${rawLabel}-${index}`} className="group/bar flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[10.5px] font-bold tabular-nums text-ink/70">{formatValue(value)}</span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  title={`${label}: ${formatValue(value)}`}
                  className={cn("w-full max-w-[46px] rounded-t-lg transition-all duration-500", BAR_TONES[tone])}
                  style={{ height: `${percent}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-muted">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card p-5 sm:p-6", className)}>
      {title || actions ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title ? <h3 className="font-display text-xl font-medium text-ink">{title}</h3> : null}
            {description ? <p className="mt-0.5 text-[13px] text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Small horizontal progress bar used for status / category breakdowns. */
export function BreakdownRow({
  label,
  value,
  max,
  display,
  tone = "forest",
}: {
  label: string;
  value: number;
  max: number;
  display?: string;
  tone?: "forest" | "marigold" | "sky" | "chili" | "neutral";
}) {
  const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 3 : 0) : 0;
  const palette = STAT_TONES[tone].bar;
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 truncate text-[13px] font-semibold text-ink/80">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
        <div className={cn("h-full rounded-full", palette)} style={{ width: `${width}%` }} />
      </div>
      <span className="w-14 shrink-0 text-right text-[13px] font-bold tabular-nums text-ink">
        {display ?? value}
      </span>
    </div>
  );
}
