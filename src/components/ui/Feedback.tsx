import type { ReactNode } from "react";
import { Inbox, LoaderCircle, RefreshCw, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/format";
import { Button } from "./Button";

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn("h-5 w-5 animate-spin", className)} aria-hidden="true" />;
}

export function LoadingBlock({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-16 text-muted", className)} role="status">
      <Spinner className="h-6 w-6 text-forest-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="container-page flex min-h-[55vh] items-center justify-center">
      <LoadingBlock label={label} />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card flex flex-col items-center px-6 py-14 text-center", className)}>
      <div className="dash-grid mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-ivory text-forest">
        {icon ?? <Inbox className="h-7 w-7" />}
      </div>
      <h3 className="font-display text-2xl font-medium text-ink">{title}</h3>
      {description ? <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("card flex flex-col items-center px-6 py-12 text-center", className)} role="alert">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-chili-100 text-chili">
        <TriangleAlert className="h-6 w-6" />
      </div>
      <h3 className="font-display text-2xl font-medium text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-sky/25 bg-sky-100/70 text-[#1f4d63]",
    success: "border-forest-100 bg-forest-50 text-forest-700",
    warning: "border-marigold/35 bg-marigold-100/70 text-[#6f4a04]",
    danger: "border-chili/25 bg-chili-100/70 text-chili-600",
  } as const;
  return (
    <div className={cn("rounded-2xl border px-4 py-3 text-sm leading-relaxed", tones[tone], className)}>
      {title ? <p className="mb-0.5 font-bold">{title}</p> : null}
      {children}
    </div>
  );
}
