"use client";

import {
  ArrowLeft,
  ArrowRight,
  CircleDollarSign,
  CircleSlash,
  CreditCard,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  Star,
  Store,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge, TransactionStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { Textarea } from "@/components/ui/Field";
import { Stars } from "@/components/ui/Stars";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { cn, CONDITION_LABELS, formatDate, formatTaka, timeAgo } from "@/lib/format";
import type { AdminPayment, Order } from "@/lib/types";

interface AdminOrderDetailResponse extends Order {
  payments?: AdminPayment[];
  review: (Order["review"] & { createdAt?: string }) | null;
}

export function AdminOrderDetail() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id ?? "";
  const toast = useToast();

  const [order, setOrder] = useState<AdminOrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundRelist, setRefundRelist] = useState(true);
  const [refundLoading, setRefundLoading] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await api.get<AdminOrderDetailResponse>(`/admin/orders/${orderId}`);
      setOrder(response.data);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setNotFound(true);
      else setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  /* ------------------------------ Cancel unpaid ------------------------------ */

  const handleCancel = async () => {
    if (!order || cancelLoading) return;
    setCancelLoading(true);
    try {
      const response = await api.patch<Order>(`/admin/orders/${order.id}/cancel`);
      toast.success(response.message ?? "Unpaid order cancelled and listing released.");
      setCancelOpen(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCancelOpen(false);
      setReloadKey((key) => key + 1);
    } finally {
      setCancelLoading(false);
    }
  };

  /* --------------------------------- Refund --------------------------------- */

  const openRefund = () => {
    setRefundReason("");
    setRefundRelist(true);
    setRefundOpen(true);
  };

  const handleRefund = async () => {
    if (!order || refundLoading) return;
    setRefundLoading(true);
    try {
      const response = await api.patch<Order>(`/admin/orders/${order.id}/refund`, {
        reason: refundReason.trim(),
        relist: refundRelist,
      });
      toast.success(response.message ?? "Order refunded and both parties notified.");
      setRefundOpen(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setRefundOpen(false);
      setReloadKey((key) => key + 1);
    } finally {
      setRefundLoading(false);
    }
  };

  if (loading && !order) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading order">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-28 rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="skeleton h-48 rounded-2xl" />
            <div className="skeleton h-56 rounded-2xl" />
            <div className="skeleton h-48 rounded-2xl" />
          </div>
          <div className="skeleton h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div>
        <ErrorState title="Order not found" message="This order doesn't exist or the link is mistyped." />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/admin/orders">Back to orders</ButtonLink>
        </div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <ErrorState
        title="We couldn't load this order"
        message={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (!order) return null;

  const buyerName = order.buyer?.name ?? order.buyerSnapshot.name;
  const buyerEmail = order.buyer?.email ?? order.buyerSnapshot.email;
  const sellerName =
    order.seller?.businessName || order.seller?.name || order.sellerSnapshot.businessName || order.sellerSnapshot.name;
  const delivery = order.shippingAddress;
  const payments = order.payments ?? [];
  const unpaid = order.paymentStatus === "unpaid";
  const paid = order.paymentStatus === "paid";
  const canCancel = order.status === "pending" && unpaid;
  const canRefund = paid;
  const review = order.review;
  const orderNumber = order.id.slice(-6).toUpperCase();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/admin/orders"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to orders
        </Link>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-paper px-3.5 py-1.5 text-[12.5px] font-bold text-forest transition hover:bg-forest-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Order #{orderNumber}</p>
          <h2 className="mt-1 font-display text-[28px] font-medium leading-tight tracking-tight text-ink sm:text-[32px]">
            {order.listingSnapshot.title}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Placed {formatDate(order.createdAt, "datetime")} · {timeAgo(order.createdAt)} · {formatTaka(order.amount)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      {/* Contextual guidance */}
      {canCancel && !order.isReservationActive ? (
        <Notice tone="warning" title="Checkout abandoned — safe to cancel">
          The buyer never completed payment and their reservation has expired. Cancel the order to close it cleanly
          and release the listing (it is already available to other buyers once its reservation lapses).
        </Notice>
      ) : null}
      {canCancel && order.isReservationActive ? (
        <Notice tone="info" title="Buyer is still checking out">
          This order is unpaid and the reservation is still active
          {order.reservedUntil ? ` until ${formatDate(order.reservedUntil, "datetime")}` : ""}. You can cancel it to
          release the listing immediately, or wait for the reservation to expire.
        </Notice>
      ) : null}
      {paid && order.status === "confirmed" ? (
        <Notice tone="success" title="Payment received — waiting for the seller to ship">
          The seller has been notified and has the buyer&apos;s delivery details. If the buyer asks for a refund or the
          seller can&apos;t fulfil, issue a refund below.
        </Notice>
      ) : null}
      {order.status === "shipped" ? (
        <Notice tone="info" title="Order in transit">
          Shipped {order.shippedAt ? formatDate(order.shippedAt, "datetime") : ""}. Either the seller or the buyer can
          mark it as delivered.
        </Notice>
      ) : null}
      {order.status === "delivered" ? (
        <Notice tone="success" title="Delivered">
          Completed {order.deliveredAt ? formatDate(order.deliveredAt, "datetime") : ""}. The buyer can leave a review
          and refunds can still be issued from this page if something went wrong.
        </Notice>
      ) : null}
      {order.status === "cancelled" ? (
        <Notice tone="info" title="Order cancelled">
          The order was cancelled before payment and the listing was released back to the marketplace. No money moved.
        </Notice>
      ) : null}
      {order.status === "refunded" ? (
        <Notice tone="warning" title="Payment refunded">
          {formatTaka(order.amount)} was returned to the buyer
          {order.refundedAt ? ` on ${formatDate(order.refundedAt, "datetime")}` : ""}. Both the buyer and seller were
          notified. Review the payment attempts below for the gateway response.
        </Notice>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="min-w-0 space-y-5">
          {/* Item */}
          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Item ordered</h3>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              <Link
                href={`/listings/${order.listingId}`}
                className="block h-44 w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-sand sm:h-28 sm:w-36"
              >
                {order.listingSnapshot.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={order.listingSnapshot.image}
                    alt={order.listingSnapshot.title}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/listings/${order.listingId}`}
                  className="font-display text-xl font-medium leading-snug text-ink underline-offset-2 hover:text-forest-700 hover:underline"
                >
                  {order.listingSnapshot.title}
                </Link>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {order.listingSnapshot.location}
                  </span>
                  <span>·</span>
                  <span>{CONDITION_LABELS[order.listingSnapshot.condition]}</span>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                  <p className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</p>
                  <p className="text-[12px] text-muted">
                    Snapshot taken at checkout — the listing may have changed since.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Parties */}
          <div className="grid gap-5 sm:grid-cols-2">
            <section className="card p-5">
              <h3 className="flex items-center gap-2 font-display text-xl font-medium text-ink">
                <Package className="h-5 w-5 text-forest-600" /> Buyer &amp; delivery
              </h3>
              <p className="mt-3 text-sm font-bold text-ink">{buyerName}</p>
              <p className="text-[12.5px] text-muted">{buyerEmail}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                <a href={`mailto:${buyerEmail}`} className="inline-flex items-center gap-1.5 font-semibold text-ink/80 hover:text-forest">
                  <Mail className="h-3.5 w-3.5 text-forest-600" /> Email buyer
                </a>
                {delivery?.phone ? (
                  <a href={`tel:${delivery.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-ink/80 hover:text-forest">
                    <Phone className="h-3.5 w-3.5 text-forest-600" /> {delivery.phone}
                  </a>
                ) : null}
              </div>
              <div className="mt-3 rounded-xl border border-line bg-ivory/60 p-3.5 text-[13px] leading-relaxed">
                {delivery?.address ? (
                  <>
                    <p className="font-semibold text-ink">
                      {delivery.fullName || buyerName}
                      {delivery.phone ? ` · ${delivery.phone}` : ""}
                    </p>
                    <p className="mt-0.5 whitespace-pre-line text-ink/80">{delivery.address}</p>
                    <p className="mt-0.5 text-muted">{delivery.city}</p>
                    {delivery.note ? (
                      <p className="mt-2 rounded-lg border border-dashed border-marigold/40 bg-marigold-100/50 px-2.5 py-1.5 text-[12px] text-[#6f4a04]">
                        <strong className="font-bold">Note:</strong> {delivery.note}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-muted">The buyer hasn&apos;t saved a delivery address yet.</p>
                )}
              </div>
              <Link
                href={`/dashboard/admin/users/${order.buyerId}`}
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
              >
                View buyer account <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>

            <section className="card p-5">
              <h3 className="flex items-center gap-2 font-display text-xl font-medium text-ink">
                <Store className="h-5 w-5 text-forest-600" /> Seller
              </h3>
              <p className="mt-3 text-sm font-bold text-ink">{sellerName}</p>
              <p className="text-[12.5px] text-muted">{order.seller?.name ?? order.sellerSnapshot.name}</p>
              <div className="mt-3 rounded-xl border border-line bg-ivory/60 p-3.5 text-[12.5px] leading-relaxed text-muted">
                <p className="font-bold text-ink">Fulfilment timeline</p>
                <ul className="mt-2 space-y-1.5">
                  <li className="flex justify-between gap-3">
                    <span>Placed</span>
                    <span className="font-semibold text-ink/80">{formatDate(order.createdAt, "datetime")}</span>
                  </li>
                  <li className="flex justify-between gap-3">
                    <span>Paid</span>
                    <span className="font-semibold text-ink/80">
                      {order.paidAt ? formatDate(order.paidAt, "datetime") : "—"}
                    </span>
                  </li>
                  <li className="flex justify-between gap-3">
                    <span>Shipped</span>
                    <span className="font-semibold text-ink/80">
                      {order.shippedAt ? formatDate(order.shippedAt, "datetime") : "—"}
                    </span>
                  </li>
                  <li className="flex justify-between gap-3">
                    <span>Delivered</span>
                    <span className="font-semibold text-ink/80">
                      {order.deliveredAt ? formatDate(order.deliveredAt, "datetime") : "—"}
                    </span>
                  </li>
                  {order.cancelledAt ? (
                    <li className="flex justify-between gap-3">
                      <span>{order.status === "refunded" ? "Refunded" : "Cancelled"}</span>
                      <span className="font-semibold text-ink/80">{formatDate(order.cancelledAt, "datetime")}</span>
                    </li>
                  ) : null}
                </ul>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                <Link
                  href={`/dashboard/admin/sellers/${order.sellerId}`}
                  className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
                >
                  View seller profile <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/listings/${order.listingId}`}
                  className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
                >
                  View listing <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          </div>

          {/* Payments */}
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h3 className="font-display text-xl font-medium text-ink">Payment attempts</h3>
                <p className="mt-0.5 text-[13px] text-muted">
                  Every checkout session and payment record linked to this order
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-3 py-1 text-[11.5px] font-bold text-forest-700">
                <CreditCard className="h-3.5 w-3.5" /> {payments.length} {payments.length === 1 ? "record" : "records"}
              </span>
            </div>
            {payments.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted sm:px-6">
                No payment has been attempted for this order yet.
              </p>
            ) : (
              <ul className="divide-y divide-line/70">
                {payments.map((payment) => (
                  <li key={payment.id} className="px-5 py-4 sm:px-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                          <span className="truncate font-mono text-[12.5px]">{payment.transactionId}</span>
                          <TransactionStatusBadge status={payment.status} />
                        </p>
                        <p className="mt-1 text-[12px] text-muted">
                          {payment.method} · created {formatDate(payment.createdAt, "datetime")}
                          {payment.updatedAt && payment.updatedAt !== payment.createdAt
                            ? ` · updated ${formatDate(payment.updatedAt, "datetime")}`
                            : ""}
                        </p>
                      </div>
                      <p className="font-display text-xl font-semibold tabular-nums text-ink">
                        {formatTaka(payment.amount)}
                      </p>
                    </div>
                    {payment.providerPaymentIntentId || payment.providerSessionId ? (
                      <dl className="mt-2.5 grid gap-1.5 rounded-xl border border-line bg-ivory/60 px-3.5 py-2.5 text-[11.5px] sm:grid-cols-2">
                        {payment.providerPaymentIntentId ? (
                          <div className="min-w-0">
                            <dt className="font-bold uppercase tracking-[0.12em] text-muted">Payment intent</dt>
                            <dd className="truncate font-mono text-ink/80">{payment.providerPaymentIntentId}</dd>
                          </div>
                        ) : null}
                        {payment.providerSessionId ? (
                          <div className="min-w-0">
                            <dt className="font-bold uppercase tracking-[0.12em] text-muted">Checkout session</dt>
                            <dd className="truncate font-mono text-ink/80">{payment.providerSessionId}</dd>
                          </div>
                        ) : null}
                      </dl>
                    ) : null}
                    {payment.gatewayResponse && Object.keys(payment.gatewayResponse).length > 0 ? (
                      <details className="mt-2.5 rounded-xl border border-line bg-paper px-3.5 py-2.5">
                        <summary className="cursor-pointer text-[12px] font-bold text-forest">
                          Gateway response
                        </summary>
                        <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-ink/75">
                          {JSON.stringify(payment.gatewayResponse, null, 2)}
                        </pre>
                      </details>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Review */}
          {review ? (
            <section className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl font-medium text-ink">Buyer&apos;s review</h3>
                <Link
                  href="/dashboard/admin/reviews"
                  className="inline-flex items-center gap-1 text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
                >
                  Manage reviews <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <Stars rating={review.rating} size="md" />
                <span className="text-[12.5px] font-semibold text-muted">
                  {review.rating}.0 / 5{review.createdAt ? ` · ${formatDate(review.createdAt, "long")}` : ""}
                </span>
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-ink/85">“{review.comment}”</p>
            </section>
          ) : order.status === "delivered" ? (
            <p className="flex items-center gap-2 rounded-2xl border border-dashed border-line bg-paper px-4 py-3 text-[13px] text-muted">
              <Star className="h-4 w-4 text-marigold-600" /> The buyer hasn&apos;t left a review for this order yet.
            </p>
          ) : null}
        </div>

        {/* Aside */}
        <aside className="space-y-4 lg:sticky lg:top-[124px]">
          <section className="card overflow-hidden">
            <div className="border-b border-line bg-ivory/70 px-5 py-3.5">
              <h3 className="font-display text-xl font-medium text-ink">Order summary</h3>
            </div>
            <div className="space-y-4 p-5">
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Order #</dt>
                  <dd className="font-mono text-[12.5px] font-semibold text-ink">#{orderNumber}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Item price</dt>
                  <dd className="font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Currency</dt>
                  <dd className="font-semibold uppercase text-ink">{order.currency}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-dashed border-line pt-3">
                  <dt className="font-display text-lg font-medium text-ink">Total</dt>
                  <dd className="font-display text-2xl font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</dd>
                </div>
              </dl>

              <div className="flex items-start gap-2 rounded-2xl border border-line bg-ivory/60 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                <CircleDollarSign className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                <span>
                  Payment is collected through Stripe in test mode and verified on the server before an order is marked
                  paid. Refunds go back through the same payment method.
                </span>
              </div>

              {canCancel || canRefund ? (
                <div className="space-y-2">
                  {canRefund ? (
                    <Button size="lg" className="w-full" onClick={openRefund} disabled={refundLoading || cancelLoading}>
                      <RotateCcw className="h-[18px] w-[18px]" /> Refund buyer
                    </Button>
                  ) : null}
                  {canCancel ? (
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full text-chili hover:border-chili/40 hover:bg-chili-100/60"
                      onClick={() => setCancelOpen(true)}
                      disabled={cancelLoading || refundLoading}
                    >
                      <CircleSlash className="h-[18px] w-[18px]" /> Cancel unpaid order
                    </Button>
                  ) : null}
                </div>
              ) : (
                <p className="flex items-start gap-2 rounded-2xl border border-dashed border-line bg-ivory/70 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
                  <Package className="mt-0.5 h-4 w-4 shrink-0" />
                  {unpaid
                    ? "This order can no longer be cancelled from here because it is already closed."
                    : "No admin action is needed for this order right now."}
                </p>
              )}

              {paid && order.status === "delivered" ? (
                <p className="text-[11.5px] leading-relaxed text-muted">
                  Refunds remain available after delivery so you can resolve disputes. Refunding does not delete the
                  order; the record stays here with the refunded payment attempts.
                </p>
              ) : null}
            </div>
          </section>

          <section className="card p-5">
            <h3 className="font-display text-lg font-medium text-ink">Need the full picture?</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              Payment records for every order live in the transactions console, together with totals for paid volume,
              refunds and failed attempts.
            </p>
            <Link
              href={`/dashboard/admin/transactions?q=${encodeURIComponent(order.id)}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
            >
              View matching transactions <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </aside>
      </div>

      {/* Cancel confirm */}
      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this unpaid order?"
        description="The order is marked cancelled, the buyer's reservation is released immediately and the listing becomes available to other buyers again. No money has been paid, so no refund is needed."
        confirmLabel={cancelLoading ? "Cancelling…" : "Yes, cancel order"}
        cancelLabel="Keep order"
        tone="danger"
        loading={cancelLoading}
        onConfirm={handleCancel}
        onClose={() => {
          if (!cancelLoading) setCancelOpen(false);
        }}
      >
        <div className="rounded-2xl border border-line bg-ivory/60 p-3.5 text-[13px]">
          <p className="font-bold text-ink">{order.listingSnapshot.title}</p>
          <p className="mt-0.5 text-muted">
            #{orderNumber} · {buyerName} · {formatTaka(order.amount)}
          </p>
        </div>
      </ConfirmDialog>

      {/* Refund modal */}
      <Modal
        open={refundOpen}
        onClose={() => {
          if (!refundLoading) setRefundOpen(false);
        }}
        title="Refund this order?"
        description="The full amount is returned through the original payment method (Stripe in test mode for card payments, recorded locally for seeded payments). Both the buyer and seller are notified."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRefundOpen(false)}
              disabled={refundLoading}
              className="inline-flex h-11 items-center justify-center rounded-full border border-forest/20 px-5 text-sm font-semibold text-forest transition hover:bg-forest-50 disabled:opacity-50"
            >
              Keep payment
            </button>
            <button
              type="button"
              onClick={handleRefund}
              disabled={refundLoading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-chili px-5 text-sm font-semibold text-white transition hover:bg-chili-600 disabled:opacity-60"
            >
              {refundLoading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              {refundLoading ? "Refunding…" : `Refund ${formatTaka(order.amount)}`}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-ivory/60 p-3.5">
            <p className="font-display text-lg font-medium text-ink">{order.listingSnapshot.title}</p>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Order #{orderNumber} · buyer {buyerName} · seller {sellerName} ·{" "}
              {formatTaka(order.amount)}
            </p>
          </div>

          <Notice tone="warning" title="This can't be undone">
            Once refunded, the order is closed as refunded and the payment record is updated. If the listing has already
            been marked sold, you can optionally relist it so it goes live again.
          </Notice>

          <div>
            <label htmlFor="refund-reason" className="label">
              Internal note / reason <span className="font-medium normal-case text-muted">(optional)</span>
            </label>
            <Textarea
              id="refund-reason"
              rows={3}
              value={refundReason}
              onChange={(event) => setRefundReason(event.target.value)}
              placeholder="e.g. Buyer reported the item arrived damaged; seller agreed to a refund."
              maxLength={300}
            />
            <p className="mt-1 text-right text-[12px] tabular-nums text-muted">{refundReason.trim().length}/300</p>
          </div>

          {order.status !== "cancelled" ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-paper p-3.5">
              <input
                type="checkbox"
                checked={refundRelist}
                onChange={(event) => setRefundRelist(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--color-forest)]"
              />
              <span>
                <span className="block text-sm font-bold text-ink">Relist the item after refunding</span>
                <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">
                  If this listing was marked sold, put it back on the marketplace as active (not featured) so the seller
                  can try to sell it again. Has no effect if the listing is already active or was removed.
                </span>
              </span>
            </label>
          ) : null}

          <p className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-marigold-600" />
            For Stripe card payments the refund is sent to Stripe first; if Stripe rejects the refund, nothing is
            changed and the error is shown so you can retry.
          </p>
        </div>
      </Modal>
    </div>
  );
}
