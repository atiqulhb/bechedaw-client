"use client";

import { Heart, RefreshCw, ShoppingBag } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeading } from "@/components/dashboard/ui";
import { useWishlist } from "@/components/providers";
import { ListingCard } from "@/components/listings/ListingCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatNumber } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function UserWishlist() {
  const { ids, refresh } = useWishlist();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const previousIds = useRef<string[]>(ids);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<Listing[]>("/wishlist");
      setListings(Array.isArray(response.data) ? response.data : []);
      // Keep the global heart state in sync with the authoritative list.
      void refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  // When a listing is removed via its heart, drop the card from this view.
  useEffect(() => {
    const before = new Set(previousIds.current);
    const now = new Set(ids);
    const removed = [...before].filter((id) => !now.has(id));
    previousIds.current = ids;
    if (removed.length > 0) {
      setListings((current) => current.filter((listing) => !removed.includes(listing.id)));
    }
  }, [ids]);

  return (
    <div>
      <PageHeading
        title="My wishlist"
        description="Items you've saved for later. Tap the heart on a card to remove it."
        actions={
          <>
            <ButtonLink href="/listings" size="md">
              <ShoppingBag className="h-4 w-4" /> Browse listings
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh wishlist"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && listings.length > 0 && "animate-spin")} />
            </button>
          </>
        }
      />

      {loading && listings.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading wishlist">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-[330px] rounded-2xl" />
          ))}
        </div>
      ) : error && listings.length === 0 ? (
        <ErrorState
          title="We couldn't load your wishlist"
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-7 w-7" />}
          title="Nothing saved yet"
          description="Tap the heart on any listing to keep it here while you decide. Saved items stay with your account across devices."
          action={<ButtonLink href="/listings">Find something you love</ButtonLink>}
        />
      ) : (
        <>
          <p className="mb-4 text-[13px] font-semibold text-muted">
            {formatNumber(listings.length)} saved {listings.length === 1 ? "item" : "items"}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
