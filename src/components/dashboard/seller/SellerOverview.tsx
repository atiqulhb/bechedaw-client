"use client";

import {
  ArrowRight,
  CircleDollarSign,
  Clock,
  Eye,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Tag,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BarChart, BreakdownRow, PageHeading, Panel, StatCard } from "@/components/dashboard/ui";
import { useAppSession } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { api, getErrorMessage } from "@/lib/api";
import {
  cn,
  formatDate,
  formatNumber,
  formatTaka,
  LISTING_STATUS_LABELS,
  timeAgo,
} from "@/lib/format";
import type { ListingStatus, Order, SellerDashboard } from "@/lib/types";

const STATUS_TONES: Record<string, "forest" | "marigold" | "chili" | "neutral" | "sky"> = {
  active: "forest",
  pending: "marigold",
  rejected: "chili",
  sold: "sky",
};

export function SellerOverview() {
  const { user } = useAppSession();
  const [data, setData] = useState<SellerDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<SellerDashboard>("/dashboard/seller");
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
      <div className="space-y-5" role="status" aria-label="Loading seller dashboard">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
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
        title="We couldn't load your seller dashboard"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!data) return null;

  const { stats } = data;
  const firstName = (user?.name ?? "there").split(" ")[0];
  const businessName = user?.businessName?.trim() || null;
  const statusByKey = new Map(data.listingStatus.map((row) => [row.status, row.count]));
  const statuses: ListingStatus[] = ["active", "pending", "sold", "rejected"];
  const maxStatus = Math.max(...statuses.map((status) => statusByKey.get(status) ?? 0), 1);
  const needsAction = stats.pendingShipments > 0 || stats.pending > 0;
  void timeAgo;

  return (
    <div className="space-y-6">
      <PageHeading
        title={`Hello, ${firstName}`}
        description={
          businessName
            ? `Here's how ${businessName} is doing today — listings, moderation and orders at a glance.`
            : "Here's how your listings, moderation and orders are doing today."
        }
        actions={
          <>
            <ButtonLink href="/dashboard/seller/listings/create" size="md">
              <Plus className="h-4 w-4" /> Create listing
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh seller dashboard"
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

      {needsAction ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-marigold/35 bg-marigold-100/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#6f4a04]">
            <Truck className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              {stats.pendingShipments > 0 ? (
                <>
                  <strong className="font-bold">
                    {stats.pendingShipments} paid {stats.pendingShipments === 1 ? "order is" : "orders are"} waiting to
                    ship.
                  </strong>{" "}
                </>
              ) : null}
              {stats.pending > 0 ? (
                <>
                  {stats.pending} {stats.pending === 1 ? "listing is" : "listings are"} in the moderation queue.
                </>
              ) : null}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {stats.pendingShipments > 0 ? (
              <Link
                href="/dashboard/seller/sales"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-[12.5px] font-bold text-ivory transition hover:bg-forest-700"
              >
                View sales <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
            {stats.pending > 0 ? (
              <Link
                href="/dashboard/seller/listings"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-forest/25 bg-paper px-4 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
              >
                View listings
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Live listings"
          value={formatNumber(stats.active)}
          hint={`${formatNumber(stats.totalListings)} total · ${stats.pending} in review · ${stats.sold} sold`}
          icon={Tag}
          tone="forest"
        />
        <StatCard
          label="Revenue"
          value={formatTaka(stats.revenue, { compact: stats.revenue >= 100000 })}
          hint={`${formatNumber(stats.totalOrders)} orders · ${stats.deliveredOrders} delivered`}
          icon={CircleDollarSign}
          tone="marigold"
        />
        <StatCard
          label="Needs shipping"
          value={formatNumber(stats.pendingShipments)}
          hint="Paid orders waiting for you to dispatch"
          icon={Truck}
          tone={stats.pendingShipments > 0 ? "chili" : "neutral"}
        />
        <StatCard
          label="Delivered"
          value={formatNumber(stats.deliveredOrders)}
          hint="Completed orders buyers can review"
          icon={PackageCheck}
          tone="sky"
        />
      </div>

      {/* Revenue + status mix */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel
          title="Revenue trend"
          description="Paid order value over the last 6 months"
          actions={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1 text-[11.5px] font-bold text-forest-700">
              <Eye className="h-3.5 w-3.5" /> 6-month view
            </span>
          }
        >
          <BarChart
            data={data.monthlyRevenue}
            valueKey="revenue"
            formatValue={(value) => (value > 0 ? formatTaka(value, { compact: true }) : "৳0")}
            tone="marigold"
            emptyLabel="No paid orders in the last 6 months yet. Your revenue will appear here as orders come in."
          />
        </Panel>

        <Panel title="Listing status" description="Where all of your listings currently stand">
          <div className="space-y-3.5">
            {statuses.map((status) => {
              const count = statusByKey.get(status) ?? 0;
              return (
                <BreakdownRow
                  key={status}
                  label={LISTING_STATUS_LABELS[status]}
                  value={count}
                  max={maxStatus}
                  tone={STATUS_TONES[status] ?? "forest"}
                />
              );
            })}
          </div>
          <Link
            href="/dashboard/seller/listings"
            className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
          >
            Manage all listings <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Panel>
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/dashboard/seller/listings/create",
            icon: Plus,
            title: "Create a listing",
            text: "Add photos and honest details. It goes live after admin review.",
          },
          {
            href: "/dashboard/seller/listings",
            icon: Tag,
            title: "Manage listings",
            text: "Edit prices, fix rejected items and remove old listings.",
          },
          {
            href: "/dashboard/seller/sales",
            icon: Package,
            title: "Fulfil sales",
            text: "See buyers' delivery details and mark orders shipped.",
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "group card flex items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-lift",
            )}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700 transition group-hover:bg-forest group-hover:text-marigold">
              <item.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-medium leading-snug text-ink">{item.title}</span>
              <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{item.text}</span>
            </span>
          </Link>
        ))}
      </div>

      {/* Recent orders */}
      <Panel
        title="Recent sales"
        description="The latest orders from buyers"
        actions={
          <Link
            href="/dashboard/seller/sales"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
          >
            All sales <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {data.recentOrders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No sales yet"
            description="Once a buyer reserves and pays for one of your listings, the order will show up here with their delivery details."
            action={
              <ButtonLink href="/dashboard/seller/listings/create">
                <Plus className="h-4 w-4" /> Create your first listing
              </ButtonLink>
            }
            className="border-0 shadow-none"
          />
        ) : (
          <ul className="divide-y divide-line/70">
            {data.recentOrders.map((order) => (
              <RecentSaleRow key={order.id} order={order} />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function RecentSaleRow({ order }: { order: Order }) {
  const needsShipping = order.status === "confirmed" && order.paymentStatus === "paid";
  return (
    <li>
      <Link
        href={`/dashboard/seller/sales/${order.id}`}
        className="group flex flex-col gap-3 py-3.5 transition first:pt-0 last:pb-0 sm:flex-row sm:items-center"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
            {order.listingSnapshot.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={order.listingSnapshot.image}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : null}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[17px] font-medium text-ink transition group-hover:text-forest-700">
              {order.listingSnapshot.title}
            </span>
            <span className="mt-0.5 block text-[12px] text-muted">
              #{order.id.slice(-6).toUpperCase()} · {order.buyer?.name ?? order.buyerSnapshot.name} ·{" "}
              {formatDate(order.createdAt)}
            </span>
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 sm:justify-end">
          {order.status === "pending" && order.paymentStatus === "unpaid" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-ink/70">
              <Clock className="h-3 w-3" /> Awaiting payment
            </span>
          ) : (
            <>
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </>
          )}
          {needsShipping ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-chili px-2.5 py-1 text-[11px] font-bold text-white">
              <Truck className="h-3 w-3" /> Ship now
            </span>
          ) : null}
          <span className="ml-auto min-w-[76px] text-right font-display text-lg font-semibold tabular-nums text-ink sm:ml-2">
            {formatTaka(order.amount)}
          </span>
        </span>
      </Link>
    </li>
  );
}
