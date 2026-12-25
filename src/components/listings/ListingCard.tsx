"use client";

import { Eye, MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WishlistHeart } from "@/components/listings/WishlistHeart";
import { ConditionBadge } from "@/components/ui/Badge";
import { PriceTag } from "@/components/ui/PriceTag";
import { cn, formatNumber, timeAgo } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function listingSellerName(listing: Listing): string {
  const seller = listing.seller;
  if (!seller) return "Bechedaw seller";
  if ("businessName" in seller && seller.businessName) return seller.businessName;
  return seller.name || "Bechedaw seller";
}

export function ListingCard({ listing, className }: { listing: Listing; className?: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = listing.images?.[0];
  const isSold = listing.status === "sold";
  const isReserved = Boolean(listing.isReserved) && listing.status === "active";
  const isPending = listing.status === "pending" || listing.status === "rejected";

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-paper transition duration-300 hover:-translate-y-1 hover:border-forest/25 hover:shadow-lift",
        className,
      )}
    >
      <Link
        href={`/listings/${listing.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-sand"
        aria-label={listing.title}
      >
        {image && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={listing.title}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className={cn(
              "h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]",
              (isSold || isPending) && "opacity-75 saturate-[0.7]",
            )}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-sand font-display text-2xl text-forest/30">
            bechedaw
          </span>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 pr-12">
          <ConditionBadge condition={listing.condition} />
          {listing.isFeatured && !isSold && !isPending ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-marigold px-2.5 py-0.5 text-[11px] font-bold leading-5 text-ink shadow-sm">
              <Sparkles className="h-3 w-3" /> Featured
            </span>
          ) : null}
        </div>

        {isSold || isReserved || isPending ? (
          <span
            className={cn(
              "absolute bottom-3 left-3 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white shadow-sm",
              isSold ? "bg-ink/85" : isPending ? "bg-marigold-600" : "bg-chili",
            )}
          >
            {isSold ? "Sold" : isPending ? (listing.status === "rejected" ? "Needs changes" : "Under review") : "Reserved"}
          </span>
        ) : null}
      </Link>

      <div className="absolute right-3 top-3 z-10">
        <WishlistHeart listingId={listing.id} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-muted">
          <span className="truncate text-forest-600">{listing.category?.name ?? "Uncategorised"}</span>
          <span className="inline-flex max-w-[55%] shrink items-center gap-1">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{listing.location}</span>
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-[19px] font-medium leading-snug text-ink">
          <Link href={`/listings/${listing.id}`} className="line-clamp-2 transition group-hover:text-forest-700">
            {listing.title}
          </Link>
        </h3>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <PriceTag price={listing.price} size="md" />
          <span className="inline-flex items-center gap-1 pb-1 text-[11.5px] text-muted">
            <Eye className="h-3.5 w-3.5" /> {formatNumber(listing.views)}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-[11.5px] text-muted">
          <span className="truncate">by {listingSellerName(listing)}</span>
          <span className="shrink-0">{timeAgo(listing.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}

export function ListingGridSkeleton({ count = 8, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-line bg-paper">
          <div className="skeleton aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-4">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-5 w-5/6" />
            <div className="skeleton h-8 w-1/2" />
            <div className="skeleton h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
