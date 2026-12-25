"use client";

import {
  ArrowRight,
  CircleDollarSign,
  Clock,
  LayoutGrid,
  Package,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Tabs } from "@/components/dashboard/Tabs";
import { BarChart, BreakdownRow, PageHeading, Panel, StatCard } from "@/components/dashboard/ui";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/Feedback";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka } from "@/lib/format";
import type { AdminDashboard, ListingStatus, Order } from "@/lib/types";

type OrderMetric = "count" | "revenue";

const STATUS_TONES: Record<ListingStatus, "forest" | "marigold" | "chili" | "neutral"> = {
  active: "forest",
  pending: "marigold",
  rejected: "chili",
  sold: "neutral",
};

export function AdminOverview() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [orderMetric, setOrderMetric] = useState<OrderMetric>("revenue");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<AdminDashboard>("/dashboard/admin");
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
      <div className="space-y-5" role="status" aria-label="Loading admin dashboard">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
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
        title="We couldn't load the admin dashboard"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!data) return null;

  const { stats } = data;
  const statusByKey = new Map(data.listingStatus.map((row) => [row.status, row.count]));
  const statuses: ListingStatus[] = ["active", "pending", "sold", "rejected"];
  const maxStatus = Math.max(...statuses.map((status) => statusByKey.get(status) ?? 0), 1);
  const maxCategory = Math.max(...data.categories.map((row) => row.count), 1);
  const applicationTotal = data.applicationCounts.pending + data.applicationCounts.approved + data.applicationCounts.rejected;
  const applicationRows: Array<{ label: string; value: number; tone: "marigold" | "forest" | "chili" }> = [
    { label: "Pending", value: data.applicationCounts.pending, tone: "marigold" },
    { label: "Approved", value: data.applicationCounts.approved, tone: "forest" },
    { label: "Rejected", value: data.applicationCounts.rejected, tone: "chili" },
  ];
  const maxApplication = Math.max(...applicationRows.map((row) => row.value), 1);
  const pendingModeration = stats.pendingListings + stats.pendingApplications;

  return (
    <div className="space-y-6">
      <PageHeading
        title="Marketplace pulse"
        description="Live numbers from MongoDB aggregations — moderation queue, seller verifications, orders and revenue."
        actions={
          <>
            <ButtonLink href="/dashboard/admin/listings" size="md">
              <ShieldCheck className="h-4 w-4" /> Moderation queue
            </ButtonLink>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              aria-label="Refresh admin dashboard"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-paper text-forest transition hover:bg-forest-50"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>
          </>
        }
      />

      {error ? (
        <div className="rounded-2xl border border-chili/25 bg-chili-100/60 px-4 py-3 text-[13px] font-medium text-chili-600">
          {error}
        </div>
      ) : null}

      {pendingModeration > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-marigold/35 bg-marigold-100/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#6f4a04]">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong className="font-bold">Your queue needs attention.</strong>{" "}
              {stats.pendingListings > 0 ? (
                <>
                  {stats.pendingListings} {stats.pendingListings === 1 ? "listing is" : "listings are"} waiting for review.{" "}
                </>
              ) : null}
              {stats.pendingApplications > 0 ? (
                <>
                  {stats.pendingApplications} seller {stats.pendingApplications === 1 ? "application is" : "applications are"}{" "}
                  pending verification.
                </>
              ) : null}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {stats.pendingListings > 0 ? (
              <Link
                href="/dashboard/admin/listings?status=pending"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-[12.5px] font-bold text-ivory transition hover:bg-forest-700"
              >
                Review listings <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
            {stats.pendingApplications > 0 ? (
              <Link
                href="/dashboard/admin/seller-applications?status=pending"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-forest/25 bg-paper px-4 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
              >
                Review applications
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid volume"
          value={formatTaka(stats.totalRevenue, { compact: stats.totalRevenue >= 1000000 })}
          hint={`${formatNumber(stats.paidOrders)} paid of ${formatNumber(stats.totalOrders)} orders · ${formatTaka(stats.refundedTotal)} refunded`}
          icon={CircleDollarSign}
          tone="forest"
        />
        <StatCard
          label="Live listings"
          value={formatNumber(stats.activeListings)}
          hint={`${formatNumber(stats.totalListings)} total · ${stats.pendingListings} in review · ${stats.soldListings} sold`}
          icon={Tag}
          tone="marigold"
        />
        <StatCard
          label="Pending applications"
          value={formatNumber(stats.pendingApplications)}
          hint={`${formatNumber(stats.approvedSellers)} approved sellers · ${formatNumber(stats.totalSellers)} seller accounts`}
          icon={ShieldCheck}
          tone={stats.pendingApplications > 0 ? "chili" : "neutral"}
        />
        <StatCard
          label="Buyers"
          value={formatNumber(stats.totalUsers)}
          hint={`${formatNumber(stats.bannedUsers)} banned · ${formatNumber(stats.totalSellers)} sellers on the platform`}
          icon={Users}
          tone="sky"
        />
      </div>

      {/* Order trend + listing status */}
      <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <Panel
          title="Order trend"
          description="Orders and paid volume over the last 6 months"
          actions={
            <Tabs
              tabs={[
                { value: "revenue", label: "Revenue" },
                { value: "count", label: "Orders" },
              ]}
              value={orderMetric}
              onChange={setOrderMetric}
              label="Order chart metric"
            />
          }
        >
          <BarChart
            data={data.monthly.orders}
            valueKey={orderMetric}
            formatValue={
              orderMetric === "revenue"
                ? (value) => (value > 0 ? formatTaka(value, { compact: true }) : "৳0")
                : (value) => String(value)
            }
            tone={orderMetric === "revenue" ? "marigold" : "forest"}
            emptyLabel="No orders have been placed in the last 6 months yet."
          />
        </Panel>

        <Panel title="Listing status" description="All listings that aren't deleted">
          <div className="space-y-3.5">
            {statuses.map((status) => (
              <BreakdownRow
                key={status}
                label={status.charAt(0).toUpperCase() + status.slice(1)}
                value={statusByKey.get(status) ?? 0}
                max={maxStatus}
                tone={STATUS_TONES[status]}
              />
            ))}
          </div>
          <Link
            href="/dashboard/admin/listings"
            className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
          >
            Open moderation console <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Panel>
      </div>

      {/* Growth charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Listings added" description="New listings submitted per month">
          <BarChart
            data={data.monthly.listings}
            valueKey="count"
            tone="forest"
            emptyLabel="No listings were created in the last 6 months."
          />
        </Panel>
        <Panel title="Seller applications" description="Applications submitted per month">
          <BarChart
            data={data.monthly.applications}
            valueKey="applications"
            tone="sky"
            emptyLabel="No seller applications in the last 6 months."
          />
        </Panel>
      </div>

      {/* Categories + applications */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Panel
          title="Listings by category"
          description="Where supply is concentrated right now"
          actions={
            <Link
              href="/dashboard/admin/categories"
              className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {data.categories.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-ivory/60 px-4 py-8 text-center text-[13px] text-muted">
              No listings yet. Categories will appear once sellers start listing items.
            </p>
          ) : (
            <div className="space-y-3.5">
              {data.categories.map((row) => (
                <BreakdownRow key={row.name} label={row.name} value={row.count} max={maxCategory} tone="forest" />
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Seller applications"
          description="All-time verification outcomes"
          actions={
            <Link
              href="/dashboard/admin/seller-applications"
              className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
            >
              Open <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <div className="space-y-3.5">
            {applicationRows.map((row) => (
              <BreakdownRow
                key={row.label}
                label={row.label}
                value={row.value}
                max={maxApplication}
                display={applicationTotal > 0 ? `${row.value}` : "0"}
                tone={row.tone}
              />
            ))}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div>
              <p className="font-display text-2xl font-semibold text-ink">{formatNumber(stats.totalSellers)}</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Sellers</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-ink">{formatNumber(stats.totalOrders)}</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Orders</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-ink">{formatNumber(stats.totalListings)}</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Listings</p>
            </div>
          </div>
        </Panel>
      </div>

      {/* Recent orders */}
      <Panel
        title="Latest orders"
        description="The six most recent orders across the marketplace"
        actions={
          <Link
            href="/dashboard/admin/orders"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
          >
            All orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {data.recentOrders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No orders yet"
            description="When buyers start checking out, their orders will show up here so you can follow payment and fulfilment."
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

      <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-muted">
        <LayoutGrid className="h-3.5 w-3.5" /> Aggregated live from MongoDB · updated{" "}
        {formatDate(data.generatedAt, "datetime")}
      </p>
    </div>
  );
}

function RecentOrderRow({ order }: { order: Order }) {
  return (
    <li>
      <Link
        href={`/dashboard/admin/orders/${order.id}`}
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
            <span className="mt-0.5 block truncate text-[12px] text-muted">
              #{order.id.slice(-6).toUpperCase()} · {order.buyer?.name ?? order.buyerSnapshot.name} →{" "}
              {order.seller?.businessName || order.seller?.name || order.sellerSnapshot.businessName || order.sellerSnapshot.name}{" "}
              · {formatDate(order.createdAt)}
            </span>
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 sm:justify-end">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
          <span className="ml-auto min-w-[84px] text-right font-display text-lg font-semibold tabular-nums text-ink sm:ml-2">
            {formatTaka(order.amount)}
          </span>
        </span>
      </Link>
    </li>
  );
}
