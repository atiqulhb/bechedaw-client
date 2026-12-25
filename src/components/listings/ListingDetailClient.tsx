"use client";

import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ListingCard } from "@/components/listings/ListingCard";
import { WishlistHeart } from "@/components/listings/WishlistHeart";
import { useAppSession, useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { ConditionBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { PriceTag } from "@/components/ui/PriceTag";
import { Stars } from "@/components/ui/Stars";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, timeAgo } from "@/lib/format";
import type { ListingDetail, Order } from "@/lib/types";

export function ListingDetailClient() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const router = useRouter();
  const toast = useToast();
  const { user } = useAppSession();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);

    api
      .get<ListingDetail>(`/listings/${id}`)
      .then((response) => {
        if (cancelled) return;
        setListing(response.data);
        setActiveImage(0);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setError(getErrorMessage(err));
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const handleBuy = useCallback(async () => {
    if (!listing || buying) return;

    if (!user) {
      toast.info("Sign in to your buyer account to continue. You'll come right back here.");
      router.push(`/login?next=${encodeURIComponent(`/listings/${listing.id}`)}`);
      return;
    }
    if (user.role === "admin") {
      toast.info("Admin accounts can't place orders. Sign in as a buyer to purchase.");
      return;
    }
    if (user.id === listing.sellerId) {
      toast.info("This is your own listing.");
      return;
    }

    setBuying(true);
    try {
      const response = await api.post<Order>("/orders", { listingId: listing.id });
      const order = response.data;
      toast.success("Item reserved for you. Complete checkout within 20 minutes.");
      router.push(`/checkout/${order.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBuying(false);
      // The listing may have been reserved or sold in the meantime — refresh it.
      setReloadKey((key) => key + 1);
    }
  }, [buying, listing, router, toast, user]);

  if (loading) return <ListingDetailSkeleton />;

  if (notFound) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <span className="stamp border-forest/25 bg-paper text-forest">404 · Listing not found</span>
        <h1 className="mt-5 max-w-xl font-display text-4xl font-medium leading-tight tracking-tight text-ink sm:text-5xl">
          This listing has found its next home — or never existed.
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          It may have been sold, removed by the seller, or the link could be mistyped. Plenty of other good things are
          waiting in the marketplace.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <ButtonLink href="/listings" size="lg">
            Browse listings
          </ButtonLink>
          <ButtonLink href="/" variant="outline" size="lg">
            Back to home
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title="We couldn't load this listing"
          message={error ?? "Something went wrong. Please try again."}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  const images = Array.isArray(listing.images) ? listing.images : [];
  const safeImageIndex = Math.min(activeImage, Math.max(images.length - 1, 0));
  const mainImage = images[safeImageIndex];
  const seller = listing.seller;
  const sellerName = seller
    ? "businessName" in seller && seller.businessName
      ? seller.businessName
      : seller.name
    : "Bechedaw seller";
  const sellerDescription = seller && "businessDescription" in seller ? seller.businessDescription : "";
  const sellerAddress = seller && "address" in seller ? seller.address : "";
  const sellerMemberSince = seller && "memberSince" in seller ? seller.memberSince : null;

  const isOwner = user?.id === listing.sellerId;
  const isAdmin = user?.role === "admin";
  const available = listing.status === "active" && !listing.isReserved;

  let buyLabel = "Buy Now";
  if (listing.status === "sold") buyLabel = "Sold";
  else if (listing.status === "pending") buyLabel = "Awaiting review";
  else if (listing.status === "rejected") buyLabel = "Not approved";
  else if (listing.isReserved) buyLabel = "Reserved by another buyer";
  else if (isOwner) buyLabel = "This is your listing";
  else if (isAdmin) buyLabel = "Admins can't place orders";

  const buyDisabled = buying || !available || isOwner || isAdmin;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Listing link copied to your clipboard.");
    } catch {
      toast.info("Copy the link from your browser's address bar to share this listing.");
    }
  };

  const goToImage = (index: number) => {
    if (!images.length) return;
    setActiveImage((index + images.length) % images.length);
  };

  return (
    <div className="pb-4">
      <div className="container-page py-6 lg:py-9">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-muted">
          <Link href="/" className="hover:text-forest">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/listings" className="hover:text-forest">
            Browse
          </Link>
          {listing.category ? (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/categories/${listing.category.slug}`} className="hover:text-forest">
                {listing.category.name}
              </Link>
            </>
          ) : null}
          <span aria-hidden="true">/</span>
          <span className="max-w-[220px] truncate text-ink/70 sm:max-w-xs">{listing.title}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-10">
          {/* ------------------------------ Gallery ------------------------------ */}
          <div className="min-w-0">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-line bg-sand shadow-card">
              {mainImage && !failedImages[safeImageIndex] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mainImage}
                  alt={`${listing.title} — photo ${safeImageIndex + 1} of ${images.length}`}
                  className={cn(
                    "h-full w-full object-cover transition duration-500",
                    listing.status === "sold" && "opacity-80 saturate-[0.75]",
                  )}
                  onError={() => setFailedImages((current) => ({ ...current, [safeImageIndex]: true }))}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <span className="font-display text-4xl text-forest/25">bechedaw</span>
                </div>
              )}

              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <ConditionBadge condition={listing.condition} className="px-3 py-1 text-xs" />
                {listing.isFeatured ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-marigold px-3 py-1 text-xs font-bold text-ink shadow-sm">
                    <Sparkles className="h-3.5 w-3.5" /> Featured
                  </span>
                ) : null}
              </div>

              <div className="absolute right-4 top-4">
                <WishlistHeart listingId={listing.id} className="h-11 w-11" />
              </div>

              {listing.status === "sold" ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="-rotate-6 rounded-2xl border-[3px] border-dashed border-ivory/90 bg-ink/70 px-7 py-3 font-display text-3xl font-semibold uppercase tracking-[0.22em] text-ivory backdrop-blur-sm">
                    Sold
                  </span>
                </div>
              ) : null}
              {listing.status === "active" && listing.isReserved ? (
                <div className="absolute bottom-4 left-4 rounded-full bg-chili px-3.5 py-1.5 text-[12px] font-bold text-white shadow-sm">
                  Reserved · checkout in progress
                </div>
              ) : null}

              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => goToImage(safeImageIndex - 1)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-paper/90 text-forest shadow-paper backdrop-blur transition hover:bg-paper"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToImage(safeImageIndex + 1)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-paper/90 text-forest shadow-paper backdrop-blur transition hover:bg-paper"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <span className="absolute bottom-4 right-4 rounded-full bg-ink/70 px-2.5 py-1 text-[11.5px] font-bold text-ivory">
                    {safeImageIndex + 1} / {images.length}
                  </span>
                </>
              ) : null}
            </div>

            {images.length > 1 ? (
              <div className="no-scrollbar mt-3.5 flex gap-2.5 overflow-x-auto pb-1">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={index === safeImageIndex}
                    className={cn(
                      "h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-sand transition",
                      index === safeImageIndex
                        ? "border-forest shadow-paper"
                        : "border-line opacity-70 hover:opacity-100",
                    )}
                  >
                    {!failedImages[index] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                        onError={() => setFailedImages((current) => ({ ...current, [index]: true }))}
                      />
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Description (left column on desktop) */}
            <section className="card mt-7 hidden p-6 lg:block">
              <h2 className="font-display text-2xl font-medium text-ink">About this item</h2>
              <p className="prose-body mt-3">{listing.description}</p>
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Condition</dt>
                  <dd className="mt-1 font-semibold text-ink">{conditionLong(listing.condition)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Location</dt>
                  <dd className="mt-1 font-semibold text-ink">{listing.location}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Listed</dt>
                  <dd className="mt-1 font-semibold text-ink">{formatDate(listing.createdAt, "long")}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* ---------------------------- Info & actions --------------------------- */}
          <div className="min-w-0">
            {listing.category ? (
              <Link
                href={`/categories/${listing.category.slug}`}
                className="text-[12px] font-bold uppercase tracking-[0.18em] text-forest-600 hover:underline"
              >
                {listing.category.name}
              </Link>
            ) : null}
            <h1 className="mt-2 font-display text-[32px] font-medium leading-[1.1] tracking-tight text-ink sm:text-[40px]">
              {listing.title}
            </h1>

            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-forest-600" /> {listing.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-forest-600" /> Listed {timeAgo(listing.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-forest-600" /> {formatNumber(listing.views)} views
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <PriceTag price={listing.price} size="xl" tone="forest" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[12px] font-semibold text-muted">
                <ShieldCheck className="h-4 w-4 text-forest-600" /> Stripe-protected payment
              </span>
            </div>

            {listing.status === "sold" ? (
              <Notice tone="warning" className="mt-5" title="This item has been sold">
                Sold items stay online as a record. Have a look at similar listings below — or ask the Bechedaw
                Assistant to find something close.
              </Notice>
            ) : null}
            {listing.status === "active" && listing.isReserved ? (
              <Notice tone="warning" className="mt-5" title="Another buyer is checking out right now">
                Items are reserved for up to 20 minutes while a buyer completes payment. If the checkout doesn&apos;t
                complete, the listing becomes available again automatically.
              </Notice>
            ) : null}
            {listing.status === "pending" ? (
              <Notice tone="info" className="mt-5" title="Awaiting admin review">
                This is a preview visible only to you and admins. The listing becomes public once an admin approves
                it.
              </Notice>
            ) : null}
            {listing.status === "rejected" ? (
              <Notice tone="danger" className="mt-5" title="This listing was not approved">
                {listing.rejectionReason
                  ? `Reason from the admin: ${listing.rejectionReason}`
                  : "An admin asked for changes before this listing can go live."}
                {isOwner ? " Edit the listing from your seller dashboard to resubmit it." : ""}
              </Notice>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Button
                size="lg"
                onClick={handleBuy}
                loading={buying}
                disabled={buyDisabled}
                className="min-w-[200px] flex-1"
              >
                {!buying ? <ShoppingBag className="h-[18px] w-[18px]" /> : null}
                {buying ? "Reserving your item…" : buyLabel}
              </Button>
              <WishlistHeart listingId={listing.id} variant="pill" />
              <button
                type="button"
                onClick={handleShare}
                aria-label="Copy link to this listing"
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-forest/25 bg-paper text-forest transition hover:border-forest hover:bg-forest-50"
              >
                <Copy className="h-[18px] w-[18px]" />
              </button>
            </div>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
              {available && !isOwner && !isAdmin
                ? user
                  ? "Buying reserves this item for 20 minutes while you confirm delivery details and pay."
                  : "You'll be asked to sign in or create a free buyer account before checkout."
                : listing.status === "active" && (isOwner || isAdmin)
                  ? "You're viewing this as the seller or an admin, so checkout is disabled."
                  : null}
            </p>

            {/* Seller card */}
            {seller ? (
              <section className="card mt-7 p-5">
                <div className="flex items-start gap-3.5">
                  <Avatar name={sellerName} src={seller.image} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-medium leading-tight text-ink">{sellerName}</h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-bold text-forest-700">
                        <BadgeCheck className="h-3.5 w-3.5 text-marigold-600" /> Verified seller
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
                      {listing.sellerRating.count > 0 ? (
                        <>
                          <Stars rating={listing.sellerRating.average} />
                          <span className="font-bold text-ink">{listing.sellerRating.average.toFixed(1)}</span>
                          <span>
                            ({formatNumber(listing.sellerRating.count)} review
                            {listing.sellerRating.count === 1 ? "" : "s"})
                          </span>
                        </>
                      ) : (
                        <span>New seller · no reviews yet</span>
                      )}
                    </div>
                  </div>
                </div>

                {sellerDescription ? (
                  <p className="mt-3.5 text-[13.5px] leading-relaxed text-ink/75">{sellerDescription}</p>
                ) : null}

                <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line/80 pt-3.5 text-[12.5px] text-muted">
                  {sellerAddress ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-forest-600" /> {sellerAddress}
                    </span>
                  ) : null}
                  {sellerMemberSince ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Store className="h-3.5 w-3.5 text-forest-600" /> Selling since{" "}
                      {formatDate(sellerMemberSince, "long")}
                    </span>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* Buyer protection */}
            <ul className="mt-5 space-y-2.5 rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 p-4 text-[13px] leading-relaxed text-ink/80">
              {[
                "Pay through Stripe's encrypted checkout — Bechedaw never sees your card details.",
                "The item is reserved for you during checkout so it can't be sold twice.",
                "Confirm delivery once it arrives, then leave an honest review for the seller.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  {line}
                </li>
              ))}
            </ul>

            {isOwner ? (
              <div className="mt-5">
                <ButtonLink href="/dashboard/seller/listings" variant="outline" size="md" className="w-full">
                  Manage this listing in your seller dashboard
                </ButtonLink>
              </div>
            ) : null}
          </div>
        </div>

        {/* Description on mobile */}
        <section className="card mt-7 p-5 lg:hidden">
          <h2 className="font-display text-2xl font-medium text-ink">About this item</h2>
          <p className="prose-body mt-3">{listing.description}</p>
        </section>

        {/* Related listings */}
        {listing.related && listing.related.length > 0 ? (
          <section className="mt-16" aria-labelledby="related-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">You might also like</p>
                <h2 id="related-heading" className="mt-1.5 font-display text-3xl font-medium tracking-tight text-ink">
                  More {listing.category ? `in ${listing.category.name}` : "good finds"}
                </h2>
              </div>
              <ButtonLink
                href={listing.category ? `/categories/${listing.category.slug}` : "/listings"}
                variant="outline"
                size="sm"
              >
                See all
              </ButtonLink>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {listing.related.slice(0, 4).map((related) => (
                <ListingCard key={related.id} listing={related} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function conditionLong(condition: ListingDetail["condition"]): string {
  switch (condition) {
    case "new":
      return "Brand new";
    case "like-new":
      return "Like new";
    case "refurbished":
      return "Refurbished";
    default:
      return "Gently used";
  }
}

function ListingDetailSkeleton() {
  return (
    <div className="container-page py-8 lg:py-10" aria-label="Loading listing" role="status">
      <div className="skeleton mb-6 h-4 w-56" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-10">
        <div>
          <div className="skeleton aspect-[4/3] w-full rounded-[1.75rem]" />
          <div className="mt-3.5 flex gap-2.5">
            <div className="skeleton h-16 w-20 rounded-xl" />
            <div className="skeleton h-16 w-20 rounded-xl" />
            <div className="skeleton h-16 w-20 rounded-xl" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="skeleton h-3.5 w-24" />
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-10 w-3/4" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-14 w-48 rounded-2xl" />
          <div className="flex gap-2.5">
            <div className="skeleton h-12 flex-1 rounded-full" />
            <div className="skeleton h-12 w-44 rounded-full" />
          </div>
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="skeleton h-28 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
