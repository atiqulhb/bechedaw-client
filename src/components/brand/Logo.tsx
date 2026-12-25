import Link from "next/link";
import { cn } from "@/lib/format";

interface LogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  withLink?: boolean;
  className?: string;
}

const SIZES = {
  sm: { mark: "h-8 w-8", text: "text-xl", gap: "gap-2" },
  md: { mark: "h-10 w-10", text: "text-2xl", gap: "gap-2.5" },
  lg: { mark: "h-12 w-12", text: "text-3xl", gap: "gap-3" },
} as const;

/** The Bechedaw price-tag mark: a tag with a leaf cutout, tilted like a stall sign. */
export function LogoMark({ variant = "dark", className }: { variant?: "dark" | "light"; className?: string }) {
  const tile = variant === "light" ? "#F7F1E5" : "#17402D";
  const tag = variant === "light" ? "#17402D" : "#F7F1E5";
  return (
    <svg viewBox="0 0 44 44" role="img" aria-label="Bechedaw.com" className={cn("shrink-0", className)}>
      <rect x="1" y="1" width="42" height="42" rx="12" fill={tile} />
      <rect x="1" y="1" width="42" height="42" rx="12" fill="none" stroke="rgba(231,161,26,0.35)" strokeWidth="1" />
      <g transform="rotate(-12 22 22)">
        <path
          d="M9.5 14.5A2.5 2.5 0 0 1 12 12h9.8a3.5 3.5 0 0 1 2.5 1l9.6 9.6a2.8 2.8 0 0 1 0 4L24 36.6a2.8 2.8 0 0 1-4 0l-9.6-9.6a3.5 3.5 0 0 1-1-2.5v-10Z"
          fill={tag}
        />
        <circle cx="16" cy="18.5" r="2.3" fill={tile} />
        <path
          d="M20 23.5c2.2-3 6.4-3.6 8.3-3.2-.3 3.1-2.5 6.5-6.7 6.7"
          fill="none"
          stroke="#E7A11A"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function Logo({ variant = "dark", size = "md", withLink = true, className }: LogoProps) {
  const s = SIZES[size];
  const content = (
    <span className={cn("inline-flex items-center", s.gap, className)}>
      <LogoMark variant={variant} className={s.mark} />
      <span
        className={cn(
          "font-display font-semibold leading-none tracking-[-0.02em]",
          s.text,
          variant === "light" ? "text-ivory" : "text-forest",
        )}
      >
        bechedaw
        <span className="text-marigold">.com</span>
      </span>
    </span>
  );

  if (!withLink) return content;
  return (
    <Link href="/" aria-label="Bechedaw.com home" className="inline-flex rounded-lg">
      {content}
    </Link>
  );
}

export default Logo;
