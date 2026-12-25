import { cn, formatTaka } from "@/lib/format";

interface PriceTagProps {
  price: number;
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "forest" | "marigold" | "paper";
  className?: string;
}

const SIZES = {
  sm: "px-2.5 py-1 text-[13px] rounded-lg",
  md: "px-3 py-1.5 text-base rounded-xl",
  lg: "px-4 py-2 text-2xl rounded-xl",
  xl: "px-5 py-2.5 text-3xl sm:text-4xl rounded-2xl",
} as const;

const TONES = {
  forest: "bg-forest text-ivory",
  marigold: "bg-marigold text-ink",
  paper: "bg-paper text-forest border border-line",
} as const;

/** A price rendered like a stall tag, complete with its punched hole. */
export function PriceTag({ price, size = "md", tone = "forest", className }: PriceTagProps) {
  return (
    <span
      className={cn(
        "relative inline-flex items-center gap-1.5 font-bold leading-none tracking-tight shadow-[0_6px_16px_-10px_rgba(23,64,45,0.8)]",
        SIZES[size],
        TONES[tone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block rounded-full",
          size === "xl" ? "h-2.5 w-2.5" : "h-1.5 w-1.5",
          tone === "paper" ? "bg-line" : tone === "marigold" ? "bg-ink/40" : "bg-ivory/50",
        )}
      />
      {formatTaka(price)}
    </span>
  );
}
