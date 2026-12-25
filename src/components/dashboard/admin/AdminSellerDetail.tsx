"use client";

import {
  ArrowLeft,
  ArrowRight,
  Ban,
  CircleDollarSign,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShieldCheck,
  Tag,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { PageHeading, StatCard } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, ListingStatusBadge, OrderStatusBadge, PaymentStatusBadge, SellerStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState, Notice } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka, timeAgo } from "@/lib/format";
import type { AdminUserRow, Listing, Order } from "@/lib/types";

interface SellerDetailResponse {
  seller: AdminUserRow;
  stats: {
    listingCount: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    ordersCount: number;
    salesCount: number;
    revenue: number;
  };
  listings: Listing[];
  sales: Order[];
}

type DetailTab = "listings" | "sales";

export function AdminSellerDetail() {
  const params = useParams<{ id: string }>();
  const sellerId = params?.id ?? "";
  const toast = useToast();

  const [data, setData] = useState<SellerDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<DetailTab>("listings");

  const [banOpen, setBanOpen] = useState(false);
  const [banLoading, setBanLoading] = useState(false);

  const load = useCallback(async () => {
    if (!sellerId) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await api.get<SellerDetailResponse>(`/admin/sellers/${sellerId}`);
      setData(response.data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
      else setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const handleBanToggle = async () => {
    if (!data || banLoading) return;
    const nextBanned = !data.seller.isBanned;
    setBanLoading(true);
    try {
      const response = await api.patch<null>(`/admin/sellers/${data.seller.id}/ban`, { isBanned: nextBanned });
      toast.success(response.message ?? (nextBanned ? "Seller suspended." : "Seller reinstated."));
      setBanOpen(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBanOpen(false);
      setReloadKey((key) => key + 1);
    } finally {
      setBanLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading seller profile">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-56 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div>
        <ErrorState
          title="Seller not found"
          message="This seller account doesn't exist, was not approved as a seller, or the link is mistyped."
        />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/admin/sellers">Back to sellers</ButtonLink>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <ErrorState
        title="We couldn't load this seller"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!data) return null;

  const { seller, stats, listings, sales } = data;
  const suspended = seller.isBanned;
  const activeListings = listings.filter((listing) => listing.status === "active");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/admin/sellers"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to sellers
        </Link>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-paper px-3.5 py-1.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <PageHeading
        title={seller.businessName || seller.name}
        description={`Seller profile, catalogue and sales history for ${seller.name}.`}
        actions={
          <Button
            variant={suspended ? "primary" : "outline"}
            size="md"
            onClick={() => setBanOpen(true)}
            className={cn(!suspended && "text-chili hover:border-chili/40 hover:bg-chili-100/60")}
          >
            {suspended ? <ShieldCheck className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
            {suspended ? "Reinstate seller" : "Suspend seller"}
          </Button>
        }
      />

      {suspended ? (
        <Notice tone="danger" title="This seller is suspended">
          Their listings are hidden from buyers and they cannot create, edit or fulfil orders. Existing order history is
          preserved. Reinstate the account once the issue is resolved.
        </Notice>
      ) : null}

      {/* Profile card */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line bg-ivory/60 p-5 sm:flex-row sm:items-center sm:p-6">
          <Avatar name={seller.name} src={seller.image} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <SellerStatusBadge status={seller.sellerStatus} />
              {suspended ? (
                <Badge tone="chili" dot>
                  Suspended
                </Badge>
              ) : (
                <Badge tone="forest" dot>
                  Active account
                </Badge>
              )}
            </div>
            <h3 className="mt-1.5 font-display text-2xl font-medium leading-tight text-ink">{seller.businessName || seller.name}</h3>
            <p className="mt-0.5 text-[13px] text-muted">
              {seller.name} · joined {formatDate(seller.createdAt, "long")} · {timeAgo(seller.createdAt)}
            </p>
          </div>
          <ButtonLink href="/dashboard/admin/seller-applications" variant="outline" size="sm" className="shrink-0">
            <ShieldCheck className="h-3.5 w-3.5" /> Applications
          </ButtonLink>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <div className="space-y-2 text-[13px]">
            <p className="flex items-center gap-2 text-ink/80">
              <Mail className="h-4 w-4 shrink-0 text-forest-600" />
              <a href={`mailto:${seller.email}`} className="truncate font-semibold hover:text-forest hover:underline">
                {seller.email}
              </a>
            </p>
            <p className="flex items-center gap-2 text-ink/80">
              <Phone className="h-4 w-4 shrink-0 text-forest-600" />
              {seller.phone ? (
                <a href={`tel:${seller.phone}`} className="font-semibold hover:text-forest hover:underline">
                  {seller.phone}
                </a>
              ) : (
                <span className="text-muted">No phone on file</span>
              )}
            </p>
            <p className="flex items-start gap-2 text-ink/80">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
              {seller.address ? (
                <span className="whitespace-pre-line">{seller.address}</span>
              ) : (
                <span className="text-muted">No address on file</span>
              )}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">Business description</p>
            <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink/80">
              {seller.businessDescription || "No description provided."}
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Listings"
          value={formatNumber(stats.listingCount)}
          hint={`${stats.activeListings} live · ${stats.pendingListings} in review · ${stats.soldListings} sold`}
          icon={Tag}
          tone="forest"
        />
        <StatCard
          label="Paid sales"
          value={formatNumber(stats.salesCount)}
          hint={`${formatNumber(stats.ordersCount)} orders placed in total`}
          icon={Package}
          tone="sky"
        />
        <StatCard
          label="Revenue"
          value={formatTaka(stats.revenue, { compact: stats.revenue >= 100000 })}
          hint="Total value of paid orders"
          icon={CircleDollarSign}
          tone="marigold"
        />
        <StatCard
          label="Status"
          value={suspended ? "Suspended" : seller.sellerStatus === "approved" ? "Approved" : seller.sellerStatus ?? "—"}
          hint={suspended ? "Hidden from buyers until reinstated" : "Approved sellers can list and sell"}
          icon={suspended ? TriangleAlert : ShieldCheck}
          tone={suspended ? "chili" : "forest"}
        />
      </div>

      {/* Catalogue + sales */}
      <div>
        <Tabs
          tabs={[
            { value: "listings", label: "Listings", count: listings.length },
            { value: "sales", label: "Sales", count: sales.length },
          ]}
          value={tab}
          onChange={setTab}
          label="Seller catalogue and sales"
          className="mb-4"
        />

        {tab === "listings" ? (
          listings.length === 0 ? (
            <EmptyState
              icon={<Tag className="h-7 w-7" />}
              title="No listings yet"
              description="This seller hasn't created any listings. When they do, they'll appear here for moderation and review."
            />
          ) : (
            <div className="card divide-y divide-line/70 overflow-hidden">
              {listings.map((listing) => (
                <div key={listing.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <Link
                    href={`/listings/${listing.id}`}
                    className="block h-28 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-16 sm:w-20"
                  >
                    {listing.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listing.images[0]} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/listings/${listing.id}`}
                      className="block truncate font-display text-lg font-medium text-ink transition hover:text-forest-700"
                    >
                      {listing.title}
                    </Link>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {listing.category?.name ?? "Uncategorised"} · {listing.location} · added{" "}
                      {formatDate(listing.createdAt)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <ListingStatusBadge status={listing.status} />
                      {listing.isFeatured ? (
                        <span className="rounded-full bg-marigold-100 px-2.5 py-0.5 text-[11px] font-bold text-[#7a5205]">
                          Featured
                        </span>
                      ) : null}
                      {listing.isReserved ? <Badge tone="chili">Reserved</Badge> : null}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                    <span className="font-display text-xl font-semibold tabular-nums text-ink">
                      {formatTaka(listing.price)}
                    </span>
                    <Link
                      href={`/dashboard/admin/listings?q=${encodeURIComponent(listing.title)}`}
                      className="inline-flex items-center gap-1 text-[12px] font-bold text-forest underline-offset-2 hover:underline"
                    >
                      Moderate <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : sales.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No sales yet"
            description="Orders for this seller's listings will appear here with their payment and fulfilment status."
          />
        ) : (
          <div className="card divide-y divide-line/70 overflow-hidden">
            {sales.map((order) => (
              <Link
                key={order.id}
                href={`/dashboard/admin/orders/${order.id}`}
                className="group flex flex-col gap-3 p-4 transition hover:bg-ivory/60 sm:flex-row sm:items-center"
              >
                <span className="block h-28 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-16 sm:w-20">
                  {order.listingSnapshot.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={order.listingSnapshot.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg font-medium text-ink transition group-hover:text-forest-700">
                    {order.listingSnapshot.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-muted">
                    #{order.id.slice(-6).toUpperCase()} · buyer {order.buyer?.name ?? order.buyerSnapshot.name} ·{" "}
                    {formatDate(order.createdAt)}
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </span>
                </span>
                <span className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
                  <span className="font-display text-xl font-semibold tabular-nums text-ink">
                    {formatTaka(order.amount)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-forest">
                    Order details <ArrowRight className="h-3 w-3" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={banOpen}
        title={suspended ? "Reinstate this seller?" : "Suspend this seller?"}
        description={
          suspended
            ? `The seller regains access to their dashboard and ${activeListings.length === 0 ? "their" : `their ${activeListings.length}`} active listing${activeListings.length === 1 ? "" : "s"} become visible to buyers again. They are notified of the change.`
            : `The seller loses access to protected actions and their ${activeListings.length} active listing${activeListings.length === 1 ? "" : "s"} will be hidden from buyers. Existing orders are preserved. They are notified and you can reinstate them at any time.`
        }
        confirmLabel={banLoading ? "Updating…" : suspended ? "Yes, reinstate seller" : "Yes, suspend seller"}
        cancelLabel="Cancel"
        tone={suspended ? "primary" : "danger"}
        loading={banLoading}
        onConfirm={handleBanToggle}
        onClose={() => {
          if (!banLoading) setBanOpen(false);
        }}
      >
        <div className="rounded-2xl border border-line bg-ivory/60 p-3.5 text-[13px]">
          <p className="font-bold text-ink">{seller.businessName || seller.name}</p>
          <p className="mt-0.5 text-muted">
            {seller.email} · {formatNumber(activeListings.length)} active listings
          </p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
