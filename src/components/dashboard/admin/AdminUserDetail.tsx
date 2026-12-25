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
  Store,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { PageHeading, StatCard } from "@/components/dashboard/ui";
import { useToast } from "@/components/providers";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, OrderStatusBadge, PaymentStatusBadge, SellerStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState, Notice } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatNumber, formatTaka, ROLE_LABELS, timeAgo } from "@/lib/format";
import type { AdminUserRow, Order, OrderStatus, Role } from "@/lib/types";

interface UserDetailResponse {
  user: AdminUserRow & { businessDescription?: string };
  orders: Order[];
  applications: Array<{
    id: string;
    businessName: string;
    status: "pending" | "approved" | "rejected";
    reviewNote: string;
    createdAt: string;
    reviewedAt: string | null;
  }>;
}

type DetailAction = "ban" | "unban" | "promote" | null;

const APPLICATION_TONES: Record<string, "forest" | "marigold" | "chili"> = {
  approved: "forest",
  pending: "marigold",
  rejected: "chili",
};

export function AdminUserDetail() {
  const params = useParams<{ id: string }>();
  const userId = params?.id ?? "";
  const toast = useToast();

  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [action, setAction] = useState<DetailAction>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await api.get<UserDetailResponse>(`/admin/users/${userId}`);
      setData(response.data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
      else setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const runAction = async () => {
    if (!data || !action || actionLoading) return;
    const { user } = data;
    setActionLoading(true);
    try {
      let message: string | undefined;
      if (action === "promote") {
        const response = await api.patch<null>(`/admin/users/${user.id}/promote`);
        message = response.message ?? `${user.name} is now a seller.`;
      } else {
        const response = await api.patch<null>(`/admin/users/${user.id}/ban`, { isBanned: action === "ban" });
        message = response.message ?? (action === "ban" ? `${user.name} has been banned.` : `${user.name} has been unbanned.`);
      }
      toast.success(message);
      setAction(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setAction(null);
      setReloadKey((key) => key + 1);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading account">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-48 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div>
        <ErrorState title="Account not found" message="This user account doesn't exist or the link is mistyped." />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/admin/users">Back to buyers</ButtonLink>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <ErrorState
        title="We couldn't load this account"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!data) return null;

  const { user, orders, applications } = data;
  const isAdmin = user.role === "admin";
  const isSeller = user.role === "seller";
  const paidOrders = orders.filter((order) => order.paymentStatus === "paid");
  const spent = paidOrders.reduce((sum, order) => sum + order.amount, 0);
  const activeOrders = orders.filter(
    (order) => order.status === "pending" || order.status === "confirmed" || order.status === "shipped",
  ).length;

  const actionCopy =
    action === "ban"
      ? {
          title: `Ban ${user.name}?`,
          description:
            "The account is blocked from protected actions: ordering, wishlisting, applying to sell and using their dashboards. Order history is kept and you can unban them later.",
          confirmLabel: actionLoading ? "Banning…" : "Yes, ban user",
          tone: "danger" as const,
        }
      : action === "unban"
        ? {
            title: `Unban ${user.name}?`,
            description: "The account regains full access to Bechedaw and is notified that it has been restored.",
            confirmLabel: actionLoading ? "Restoring…" : "Yes, unban user",
            tone: "primary" as const,
          }
        : {
            title: `Promote ${user.name} to seller?`,
            description:
              "The buyer becomes an approved seller immediately and can create listings. Any pending seller application is approved automatically.",
            confirmLabel: actionLoading ? "Promoting…" : "Yes, promote to seller",
            tone: "primary" as const,
          };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/admin/users"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to buyers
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
        title={user.name}
        description="Account profile, buying activity, seller applications and moderation controls."
        actions={
          <>
            {user.role === "user" && !user.isBanned ? (
              <Button variant="outline" size="md" onClick={() => setAction("promote")}>
                <Store className="h-4 w-4" /> Promote to seller
              </Button>
            ) : null}
            {!isAdmin ? (
              <Button
                variant={user.isBanned ? "primary" : "outline"}
                size="md"
                onClick={() => setAction(user.isBanned ? "unban" : "ban")}
                className={cn(!user.isBanned && "text-chili hover:border-chili/40 hover:bg-chili-100/60")}
              >
                {user.isBanned ? <ShieldCheck className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                {user.isBanned ? "Unban account" : "Ban account"}
              </Button>
            ) : null}
          </>
        }
      />

      {user.isBanned ? (
        <Notice tone="danger" title="This account is banned">
          The user cannot place orders, manage a wishlist, apply to sell or access dashboards. Unban the account to
          restore access.
        </Notice>
      ) : null}
      {isAdmin ? (
        <Notice tone="info" title="Administrator account">
          Admin accounts can&apos;t be banned or promoted from this screen.
        </Notice>
      ) : null}

      {/* Profile */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line bg-ivory/60 p-5 sm:flex-row sm:items-center sm:p-6">
          <Avatar name={user.name} src={user.image} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={user.role === "admin" ? "sky" : isSeller ? "forest" : "neutral"}>
                {ROLE_LABELS[user.role as Role] ?? user.role}
              </Badge>
              <SellerStatusBadge status={user.sellerStatus} />
              {user.isBanned ? (
                <Badge tone="chili" dot>
                  Banned
                </Badge>
              ) : (
                <Badge tone="forest" dot>
                  Active
                </Badge>
              )}
            </div>
            <h3 className="mt-1.5 font-display text-2xl font-medium leading-tight text-ink">{user.name}</h3>
            <p className="mt-0.5 text-[13px] text-muted">
              Member since {formatDate(user.createdAt, "long")} · {timeAgo(user.createdAt)}
            </p>
          </div>
          {isSeller ? (
            <ButtonLink href={`/dashboard/admin/sellers/${user.id}`} variant="outline" size="sm" className="shrink-0">
              <Store className="h-3.5 w-3.5" /> Seller profile
            </ButtonLink>
          ) : null}
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <div className="space-y-2 text-[13px]">
            <p className="flex items-center gap-2 text-ink/80">
              <Mail className="h-4 w-4 shrink-0 text-forest-600" />
              <a href={`mailto:${user.email}`} className="truncate font-semibold hover:text-forest hover:underline">
                {user.email}
              </a>
            </p>
            <p className="flex items-center gap-2 text-ink/80">
              <Phone className="h-4 w-4 shrink-0 text-forest-600" />
              {user.phone ? (
                <a href={`tel:${user.phone}`} className="font-semibold hover:text-forest hover:underline">
                  {user.phone}
                </a>
              ) : (
                <span className="text-muted">No phone on file</span>
              )}
            </p>
            <p className="flex items-start gap-2 text-ink/80">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
              {user.address ? (
                <span className="whitespace-pre-line">{user.address}</span>
              ) : (
                <span className="text-muted">No address on file</span>
              )}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-muted">
              {isSeller ? "Business" : "Account notes"}
            </p>
            <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink/80">
              {isSeller
                ? `${user.businessName || "Unnamed business"}${
                    user.businessDescription ? ` — ${user.businessDescription}` : ""
                  }`
                : "This account is a buyer on Bechedaw. Buyers can order, save items to their wishlist, review delivered purchases and apply to become a seller."}
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Orders placed"
          value={formatNumber(orders.length)}
          hint={`${formatNumber(activeOrders)} still in progress`}
          icon={Package}
          tone="forest"
        />
        <StatCard
          label="Paid orders"
          value={formatNumber(paidOrders.length)}
          hint="Orders with a successful payment"
          icon={CircleDollarSign}
          tone="marigold"
        />
        <StatCard
          label="Total spent"
          value={formatTaka(spent, { compact: spent >= 100000 })}
          hint="Value of paid orders"
          icon={UserRound}
          tone="sky"
        />
        <StatCard
          label="Seller applications"
          value={formatNumber(applications.length)}
          hint={
            applications.length > 0
              ? `Latest: ${applications[0].status}`
              : isSeller
                ? "Approved seller account"
                : "Has never applied to sell"
          }
          icon={Store}
          tone={applications.some((app) => app.status === "pending") ? "chili" : "neutral"}
        />
      </div>

      {/* Applications */}
      {applications.length > 0 ? (
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-medium text-ink">Seller applications</h3>
              <p className="mt-0.5 text-[13px] text-muted">Every application this account has submitted</p>
            </div>
            <Link
              href="/dashboard/admin/seller-applications?status=all"
              className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
            >
              All applications <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="space-y-2.5">
            {applications.map((app) => (
              <li key={app.id} className="rounded-2xl border border-line bg-ivory/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-lg font-medium text-ink">{app.businessName}</p>
                  <Badge tone={APPLICATION_TONES[app.status] ?? "neutral"} dot>
                    {app.status === "pending" ? "Pending review" : app.status === "approved" ? "Approved" : "Rejected"}
                  </Badge>
                </div>
                <p className="mt-1 text-[12px] text-muted">
                  Submitted {formatDate(app.createdAt, "datetime")}
                  {app.reviewedAt ? ` · reviewed ${formatDate(app.reviewedAt, "datetime")}` : ""}
                </p>
                {app.reviewNote ? (
                  <p className="mt-2 rounded-xl border border-line bg-paper px-3 py-2 text-[12.5px] leading-relaxed text-ink/80">
                    <strong className="font-bold">Review note:</strong> {app.reviewNote}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Orders */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h3 className="font-display text-xl font-medium text-ink">Order history</h3>
            <p className="mt-0.5 text-[13px] text-muted">The 20 most recent orders placed by this buyer</p>
          </div>
          <Link
            href={`/dashboard/admin/orders?q=${encodeURIComponent(user.email)}`}
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
          >
            Search in orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {orders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="No orders yet"
            description="This buyer hasn't placed any orders. When they do, you'll be able to follow payment and delivery here."
            className="border-0 shadow-none"
          />
        ) : (
          <ul className="divide-y divide-line/70">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/dashboard/admin/orders/${order.id}`}
                  className="group flex flex-col gap-3 px-5 py-3.5 transition hover:bg-ivory/60 sm:flex-row sm:items-center sm:px-6"
                >
                  <span className="block h-24 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-sand sm:h-14 sm:w-16">
                    {order.listingSnapshot.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={order.listingSnapshot.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[17px] font-medium text-ink transition group-hover:text-forest-700">
                      {order.listingSnapshot.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-muted">
                      #{order.id.slice(-6).toUpperCase()} · {formatDate(order.createdAt)} · seller{" "}
                      {order.seller?.businessName || order.seller?.name || order.sellerSnapshot.businessName || order.sellerSnapshot.name}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <OrderStatusBadge status={order.status as OrderStatus} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="ml-auto min-w-[76px] text-right font-display text-lg font-semibold tabular-nums text-ink sm:ml-2">
                      {formatTaka(order.amount)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(action)}
        title={actionCopy?.title ?? ""}
        description={actionCopy?.description ?? ""}
        confirmLabel={actionCopy?.confirmLabel}
        cancelLabel="Cancel"
        tone={actionCopy?.tone ?? "primary"}
        loading={actionLoading}
        onConfirm={runAction}
        onClose={() => {
          if (!actionLoading) setAction(null);
        }}
      >
        <div className="rounded-2xl border border-line bg-ivory/60 p-3.5">
          <div className="flex items-center gap-2.5">
            <Avatar name={user.name} src={user.image} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{user.name}</p>
              <p className="truncate text-[12px] text-muted">{user.email}</p>
            </div>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
