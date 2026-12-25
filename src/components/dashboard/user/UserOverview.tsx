"use client";

import {
  ArrowRight,
  CircleDollarSign,
  Clock,
  Heart,
  Package,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BarChart, Panel, PageHeading, StatCard } from "@/components/dashboard/ui";
import { useAppSession } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { Stars } from "@/components/ui/Stars";
import { api, getErrorMessage } from "@/lib/api";
import { formatDate, formatTaka, formatNumber, timeAgo } from "@/lib/format";
import type { Order, UserDashboard } from "@/lib/types";

export function UserOverview() {
  const { user } = useAppSession();
  const [data, setData] = useState<UserDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<UserDashboard>("/dashboard/user");
      setData(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (loading && !data) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading your dashboard">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="skeleton h-72 rounded-2xl" />
          <div className="skeleton h-72 rounded-2xl" />
        </div>
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <ErrorState
        title="We couldn't load your dashboard"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!data) return null;

  const { stats } = data;
  const isApprovedSeller = user?.role === "seller" && user?.sellerStatus === "approved";
  const firstName = (user?.name ?? "there").split(" ")[0];
  const maxStatusCount = Math.max(
    ...data.recentOrders.map(() => 1),
    1,
  );
  void maxStatusCount;

  return (
    <div className="space-y-6">
      <PageHeading
        title={`Hello, ${firstName}`}
        description="Here's what's happening with your orders, wishlist and reviews."
        actions={
          <>
            <ButtonLink href="/listings" size="md">
              <ShoppingBag className="h-4 w-4" /> Browse listings
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh dashboard"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </>
        }
      />

      {error ? (
        <div className="rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active orders"
          value={formatNumber(stats.activeOrders)}
          hint="Awaiting payment, shipping or delivery confirmation"
          icon={Clock}
          tone="marigold"
        />
        <StatCard
          label="Total spent"
          value={formatTaka(stats.totalSpent, { compact: stats.totalSpent >= 100000 })}
          hint={`${formatNumber(stats.deliveredOrders)} delivered of ${formatNumber(stats.totalOrders)} orders`}
          icon={CircleDollarSign}
          tone="forest"
        />
        <StatCard
          label="Wishlist"
          value={formatNumber(stats.wishlistCount)}
          hint="Items you've saved for later"
          icon={Heart}
          tone="chili"
        />
        <StatCard
          label="Delivered"
          value={formatNumber(stats.deliveredOrders)}
          hint={
            stats.refundedTotal > 0
              ? `${formatTaka(stats.refundedTotal)} refunded`
              : "Orders confirmed as received"
          }
          icon={PackageCheck}
          tone="sky"
        />
      </div>

      {/* Chart + quick actions */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel
          title="Your spending"
          description="Paid order value over the last 6 months"
          actions={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1 text-[11.5px] font-bold text-forest-700">
              <TrendingUp className="h-3.5 w-3.5" /> 6-month trend
            </span>
          }
        >
          <BarChart
            data={data.monthlySpending}
            valueKey="spent"
            formatValue={(value) => (value > 0 ? formatTaka(value, { compact: true }) : "৳0")}
            tone="forest"
            emptyLabel="No paid orders in the last 6 months yet. Your spending will appear here."
          />
        </Panel>

        <div className="space-y-4">
          <div className="rounded-2xl bg-forest p-5 text-ivory">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-marigold text-ink">
              <Store className="h-5 w-5" />
            </span>
            {isApprovedSeller ? (
              <>
                <h3 className="mt-3 font-display text-xl font-medium leading-snug">
                  Your seller studio is ready.
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ivory/70">
                  Create listings and manage incoming orders from your seller dashboard.
                </p>
                <Link
                  href="/dashboard/seller"
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-marigold underline-offset-2 hover:underline"
                >
                  Open seller dashboard <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : user?.role === "seller" ? (
              <>
                <h3 className="mt-3 font-display text-xl font-medium leading-snug">Your application is in review.</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ivory/70">
                  An admin is verifying your business details and document. Track the status any time.
                </p>
                <Link
                  href="/dashboard/user/become-seller"
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-marigold underline-offset-2 hover:underline"
                >
                  View application status <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <h3 className="mt-3 font-display text-xl font-medium leading-snug">
                  Have good things to pass on?
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ivory/70">
                  Apply to become a verified seller and start listing in a few minutes.
                </p>
                <Link
                  href="/dashboard/user/become-seller"
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-marigold underline-offset-2 hover:underline"
                >
                  Become a seller <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>

          <div className="card divide-y divide-line/70">
            {[
              { href: "/dashboard/user/orders", label: "All my orders", icon: Package, hint: `${stats.totalOrders} total` },
              { href: "/dashboard/user/wishlist", label: "My wishlist", icon: Heart, hint: `${stats.wishlistCount} saved` },
              { href: "/dashboard/user/reviews", label: "My reviews", icon: Star, hint: "Ratings you've left" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-4 py-3 transition first:rounded-t-2xl last:rounded-b-2xl hover:bg-ivory/70"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-ink">{item.label}</span>
                  <span className="block text-[12px] text-muted">{item.hint}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <Panel
        title="Recent orders"
        description="Your latest purchases and their delivery progress"
        actions={
          <Link
            href="/dashboard/user/orders"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {data.recentOrders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-7 w-7" />}
            title="No orders yet"
            description="When you reserve something you love, it will show up here with its payment and delivery status."
            action={<ButtonLink href="/listings">Start browsing</ButtonLink>}
            className="border-0 shadow-none"
          />
        ) : (
          <ul className="divide-y divide-line/70">
            {data.recentOrders.map((order) => (
              <RecentOrderRow key={order.id} order={order} />
            ))}
          </ul>
        )}
      </Panel>

      {/* Recent reviews */}
      <Panel
        title="Recent reviews you've written"
        description="Thank you for helping the community shop with confidence"
        actions={
          <Link
            href="/dashboard/user/reviews"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
          >
            All reviews <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {data.recentReviews.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-ivory/60 px-4 py-6 text-center text-[13px] text-muted">
            You haven&apos;t reviewed any sellers yet. Once an order is delivered, you can leave a rating from the order
            page.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {data.recentReviews.map((review) => (
              <figure key={review.id} className="rounded-2xl border border-line bg-ivory/50 p-4">
                <Stars rating={review.rating} />
                <blockquote className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-ink/80">
                  “{review.comment}”
                </blockquote>
                <figcaption className="mt-3 flex items-center gap-2 border-t border-line/70 pt-2.5 text-[12px] text-muted">
                  <span className="block h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {review.listingImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={review.listingImage} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-ink">{review.listingTitle}</span>
                    <span>{timeAgo(review.createdAt)}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function RecentOrderRow({ order }: { order: Order }) {
  return (
    <li>
      <Link
        href={`/dashboard/user/orders/${order.id}`}
        className="group flex flex-col gap-3 py-3.5 transition first:pt-0 last:pb-0 sm:flex-row sm:items-center"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
            {order.listingSnapshot.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={order.listingSnapshot.image} alt="" className="h-full w-full object-cover" loading="lazy" />
            ) : null}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[17px] font-medium text-ink transition group-hover:text-forest-700">
              {order.listingSnapshot.title}
            </span>
            <span className="mt-0.5 block text-[12px] text-muted">
              #{order.id.slice(-6).toUpperCase()} · {formatDate(order.createdAt)} · {order.sellerSnapshot.businessName || order.sellerSnapshot.name}
            </span>
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 sm:justify-end">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
          <span className="ml-auto min-w-[76px] text-right font-display text-lg font-semibold tabular-nums text-ink sm:ml-2">
            {formatTaka(order.amount)}
          </span>
        </span>
      </Link>
    </li>
  );
}
