"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/format";

export function Stars({ rating, size = "sm", className }: { rating: number; size?: "sm" | "md" | "lg"; className?: string }) {
  const px = size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden="true"
          className={cn(px, value <= Math.round(rating) ? "fill-marigold text-marigold" : "fill-transparent text-line")}
          strokeWidth={1.8}
        />
      ))}
    </span>
  );
}

interface StarRatingInputProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function StarRatingInput({ value, onChange, disabled }: StarRatingInputProps) {
  const labels = ["Terrible", "Not great", "Okay", "Really good", "Excellent"];
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? "s" : ""} — ${labels[star - 1]}`}
            disabled={disabled}
            onClick={() => onChange(star)}
            className="rounded-full p-1 transition hover:scale-110 disabled:hover:scale-100"
          >
            <Star
              className={cn(
                "h-7 w-7 transition",
                star <= value ? "fill-marigold text-marigold" : "fill-transparent text-sand-dark hover:text-marigold/60",
              )}
              strokeWidth={1.8}
            />
          </button>
        ))}
      </div>
      <span className="text-sm font-semibold text-muted">{value > 0 ? labels[value - 1] : "Tap to rate"}</span>
    </div>
  );
}
