"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAppSession, useToast, useWishlist } from "@/components/providers";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/format";

interface WishlistHeartProps {
  listingId: string;
  /** "icon" is the round button used on cards; "pill" adds a visible label. */
  variant?: "icon" | "pill";
  className?: string;
}

export function WishlistHeart({ listingId, variant = "icon", className }: WishlistHeartProps) {
  const { user } = useAppSession();
  const { isWishlisted, toggle } = useWishlist();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const saved = isWishlisted(listingId);

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;

    if (!user) {
      toast.info("Sign in to save items to your wishlist.");
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role === "admin") {
      toast.info("Wishlists are available on buyer and seller accounts.");
      return;
    }

    setPending(true);
    try {
      const wishlisted = await toggle(listingId);
      toast.success(wishlisted ? "Saved to your wishlist." : "Removed from your wishlist.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={saved}
        className={cn(
          "inline-flex h-12 items-center justify-center gap-2 rounded-full border px-6 text-[15px] font-semibold transition disabled:opacity-60",
          saved
            ? "border-chili/30 bg-chili-100 text-chili-600 hover:bg-chili-100/70"
            : "border-forest/25 bg-paper text-forest hover:border-forest hover:bg-forest-50",
          className,
        )}
      >
        <Heart className={cn("h-[18px] w-[18px]", saved && "fill-chili text-chili")} />
        {saved ? "Saved to wishlist" : "Save to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={saved}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper/95 text-forest shadow-paper backdrop-blur transition hover:scale-105 hover:border-chili/40 disabled:opacity-60",
        className,
      )}
    >
      <Heart className={cn("h-[17px] w-[17px] transition", saved ? "fill-chili text-chili" : "text-forest")} />
    </button>
  );
}
