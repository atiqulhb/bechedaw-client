"use client";

import {
  ArrowLeft,
  CircleCheck,
  Clock,
  CreditCard,
  Download,
  MapPin,
  MessageSquare,
  Package,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Star,
  Store,
  TriangleAlert,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useToast } from "@/components/providers";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Field";
import { ErrorState, Notice } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { StarRatingInput, Stars } from "@/components/ui/Stars";
import { ApiError, api, getErrorMessage, getErrorFields } from "@/lib/api";
import { cn, CONDITION_LABELS, formatDate, formatTaka, timeAgo } from "@/lib/format";
import type { Order } from "@/lib/types";

interface ReviewForm {
  rating: number;
  comment: string;
}

export function UserOrderDetail() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id ?? "";
  const toast = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [confirmDeliver, setConfirmDeliver] = useState(false);
  const [delivering, setDelivering] = useState(false);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [review, setReview] = useState<ReviewForm>({ rating: 0, comment: "" });
  const [reviewErrors, setReviewErrors] = useState<Partial<Record<keyof ReviewForm | "form", string>>>({});
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const response = await api.get<Order>(`/orders/${orderId}`);
      setOrder(response.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setNotFound(true);
      else setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const handleDeliver = async () => {
    if (!order || delivering) return;
    setDelivering(true);
    try {
      const response = await api.post<Order>(`/orders/${order.id}/deliver`);
      setOrder(response.data);
      setConfirmDeliver(false);
      toast.success(response.message ?? "Delivery confirmed. You can now leave a review.");
    } catch (err) {
      setConfirmDeliver(false);
      toast.error(getErrorMessage(err));
      setReloadKey((key) => key + 1);
    } finally {
      setDelivering(false);
    }
  };

  const handleCancel = async () => {
    if (!order || cancelling) return;
    setCancelling(true);
    try {
      const response = await api.post<Order>(`/orders/${order.id}/cancel`);
      setOrder(response.data);
      setConfirmCancel(false);
      toast.success("Order cancelled. The item is available again.");
    } catch (err) {
      setConfirmCancel(false);
      toast.error(getErrorMessage(err));
      setReloadKey((key) => key + 1);
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!order || submittingReview) return;
    const nextErrors: Partial<Record<keyof ReviewForm | "form", string>> = {};
    if (review.rating < 1 || review.rating > 5) nextErrors.rating = "Pick a star rating from 1 to 5.";
    if (review.comment.trim().length < 3) nextErrors.comment = "Write at least 3 characters about your experience.";
    if (review.comment.trim().length > 1000) nextErrors.comment = "Keep your review under 1000 characters.";
    setReviewErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmittingReview(true);
    try {
      const response = await api.post<{ id: string }>("/reviews", {
        orderId: order.id,
        rating: review.rating,
        comment: review.comment.trim(),
      });
      toast.success(response.message ?? "Thank you! Your review is live.");
      setReview({ rating: 0, comment: "" });
      setReviewErrors({});
      setReloadKey((key) => key + 1);
    } catch (err) {
      const fields = getErrorFields(err) as Partial<Record<keyof ReviewForm | "form", string>>;
      setReviewErrors(Object.keys(fields).length > 0 ? fields : { form: getErrorMessage(err) });
    } finally {
      setSubmittingReview(false);
    }
  };

  const steps = useMemo(() => {
    if (!order) return [];
    return [
      {
        key: "placed",
        title: "Order placed",
        description: "You reserved this item.",
        at: order.createdAt,
        done: true,
        icon: Package,
      },
      {
        key: "paid",
        title: "Payment confirmed",
        description: "Stripe payment verified by our server.",
        at: order.paidAt,
        done: Boolean(order.paidAt) && (order.paymentStatus === "paid" || order.paymentStatus === "refunded"),
        icon: CreditCard,
      },
      {
        key: "shipped",
        title: "Shipped / handed over",
        description: "The seller dispatched your item.",
        at: order.shippedAt,
        done: Boolean(order.shippedAt),
        icon: Truck,
      },
      {
        key: "delivered",
        title: "Delivered",
        description: "You confirmed the item arrived.",
        at: order.deliveredAt,
        done: Boolean(order.deliveredAt),
        icon: PackageCheck,
      },
    ];
  }, [order]);

  if (loading && !order) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading order">
        <div className="skeleton h-8 w-48" />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="skeleton h-52 rounded-2xl" />
            <div className="skeleton h-64 rounded-2xl" />
          </div>
          <div className="skeleton h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div>
        <ErrorState
          title="Order not found"
          message="We couldn't find this order for your account. It may belong to another user or the link could be mistyped."
        />
        <div className="mt-5 flex justify-center">
          <ButtonLink href="/dashboard/user/orders">Back to my orders</ButtonLink>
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

  const payNow = order.status === "pending" && order.paymentStatus === "unpaid";
  const cancelled = order.status === "cancelled";
  const refunded = order.status === "refunded" || order.paymentStatus === "refunded";
  const delivery = order.shippingAddress;
  const sellerName = order.sellerSnapshot.businessName || order.sellerSnapshot.name;

  const handleDownloadReceipt = () => {
    if (!order.payment) return;
    const esc = (value: string) =>
      value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const shortId = order.id.slice(-6).toUpperCase();
    const paidDate = formatDate(order.paidAt ?? order.payment.createdAt, "datetime");
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Bechedaw Receipt #${esc(shortId)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1d1b16; background: #faf6ee; margin: 0; padding: 32px; }
    .sheet { max-width: 680px; margin: 0 auto; background: #fffdf8; border: 1px solid #e4d8c4; border-radius: 16px; padding: 32px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #17402d; padding-bottom: 18px; margin-bottom: 22px; }
    .brand { font-size: 24px; font-weight: 700; color: #17402d; margin: 0; }
    .sub { color: #6e6659; font-size: 13px; margin: 4px 0 0; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; background: #dcebe0; color: #17402d; }
    .badge.refunded { background: #fbecc8; color: #7a5205; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 22px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #6e6659; margin: 0 0 4px; font-weight: 700; }
    .val { font-size: 14px; font-weight: 600; margin: 0; line-height: 1.4; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0; }
    th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid #e4d8c4; font-size: 14px; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #6e6659; }
    .right { text-align: right; }
    .total td { font-size: 18px; font-weight: 700; border-bottom: none; border-top: 2px solid #1d1b16; padding-top: 14px; }
    .foot { margin-top: 26px; font-size: 12px; color: #6e6659; text-align: center; }
    .actions { text-align: center; margin-top: 18px; }
    .actions button { background: #17402d; color: #faf6ee; border: none; border-radius: 999px; padding: 10px 22px; font-size: 14px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <p class="brand">Bechedaw.com</p>
        <p class="sub">Official Payment Receipt · Community Marketplace</p>
      </div>
      <div style="text-align:right">
        <span class="badge ${refunded ? "refunded" : ""}">${esc(order.paymentStatus)}</span>
        <p class="sub" style="margin-top:8px">Order #${esc(shortId)}</p>
      </div>
    </div>
    <div class="grid">
      <div>
        <p class="label">Buyer</p>
        <p class="val">${esc(delivery.fullName || order.buyerSnapshot.name)}</p>
        <p class="sub">${esc(order.buyerSnapshot.email)}</p>
        <p class="sub">${esc(delivery.phone || "")}</p>
        <p class="sub">${esc([delivery.address, delivery.city].filter(Boolean).join(", "))}</p>
      </div>
      <div>
        <p class="label">Seller</p>
        <p class="val">${esc(sellerName)}</p>
        <p class="sub">${esc(order.listingSnapshot.location)}</p>
        <p class="label" style="margin-top:12px">Transaction ID</p>
        <p class="val" style="font-family:monospace;font-size:12px;word-break:break-all">${esc(order.payment.transactionId)}</p>
      </div>
    </div>
    <div class="grid">
      <div>
        <p class="label">Payment Method</p>
        <p class="val" style="text-transform:capitalize">${esc(order.payment.method)}</p>
      </div>
      <div>
        <p class="label">Paid On</p>
        <p class="val">${esc(paidDate)}</p>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>Item</th><th>Condition</th><th class="right">Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>${esc(order.listingSnapshot.title)}</td>
          <td>${esc(CONDITION_LABELS[order.listingSnapshot.condition])}</td>
          <td class="right">${esc(formatTaka(order.amount))}</td>
        </tr>
        <tr class="total">
          <td colspan="2">Total Paid</td>
          <td class="right">${esc(formatTaka(order.amount))}</td>
        </tr>
      </tbody>
    </table>
    <p class="foot">Thank you for shopping on Bechedaw.com. Keep this receipt for your records.</p>
    <div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div>
  </div>
</body>
</html>`;

    const popup = window.open("", "_blank", "noopener,noreferrer,width=780,height=820");
    if (!popup) {
      toast.error("Please allow pop-ups to open your payment receipt.");
      return;
    }
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/user/orders"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to my orders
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
          <p className="eyebrow">Order #{order.id.slice(-6).toUpperCase()}</p>
          <h2 className="mt-1 font-display text-[28px] font-medium leading-tight tracking-tight text-ink sm:text-[32px]">
            {order.listingSnapshot.title}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Placed {formatDate(order.createdAt, "datetime")} · Sold by {sellerName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      {payNow ? (
        order.isReservationActive ? (
          <Notice tone="warning" title="Complete payment to confirm this order">
            Your item is reserved until{" "}
            <strong className="font-bold">{formatDate(order.reservedUntil, "datetime")}</strong>. Finish paying before
            then or the reservation is released automatically.
          </Notice>
        ) : (
          <Notice tone="danger" title="This reservation has expired">
            The 20-minute hold ended before payment was completed. Refresh the order — if it was released, you can
            reserve the item again from the listing page if it&apos;s still available.
          </Notice>
        )
      ) : null}

      {order.status === "confirmed" ? (
        <Notice tone="success" title="Payment confirmed">
          {sellerName} has been notified and can now see your delivery details. They&apos;ll mark the order as shipped
          once it&apos;s on its way.
        </Notice>
      ) : null}

      {order.status === "shipped" ? (
        <Notice tone="info" title="Your item is on the way">
          {sellerName} marked this order shipped on {formatDate(order.shippedAt, "datetime")}. Once you receive it,
          confirm delivery below to unlock your review.
        </Notice>
      ) : null}

      {cancelled && !payNow ? (
        <Notice tone="info" title="Order cancelled">
          No payment was taken. The item was released back to the marketplace.
        </Notice>
      ) : null}

      {refunded ? (
        <Notice tone="warning" title="Payment refunded">
          This order was refunded{order.refundedAt ? ` on ${formatDate(order.refundedAt, "datetime")}` : ""}. Refunds
          can take 5–10 business days to appear on your statement depending on your bank.
        </Notice>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="min-w-0 space-y-5">
          {/* Progress */}
          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Order progress</h3>
            {cancelled || refunded ? (
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                {cancelled
                  ? "This order was cancelled before delivery, so the delivery timeline stopped at checkout."
                  : "This order was refunded, so delivery is no longer in progress."}
              </p>
            ) : (
              <ol className="mt-4 space-y-0">
                {steps.map((step, index) => {
                  const isLast = index === steps.length - 1;
                  const current = step.done && (isLast || !steps[index + 1]?.done);
                  return (
                    <li key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0">
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5 rounded-full",
                            steps[index + 1].done ? "bg-forest" : "bg-sand-dark",
                          )}
                        />
                      ) : null}
                      <span
                        className={cn(
                          "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2",
                          step.done
                            ? "border-forest bg-forest text-ivory"
                            : "border-dashed border-line bg-ivory text-muted",
                        )}
                      >
                        {step.done ? <CircleCheck className="h-4 w-4" /> : <step.icon className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={cn("text-sm font-bold", step.done ? "text-ink" : "text-muted")}>
                            {step.title}
                          </p>
                          {current ? (
                            <span className="rounded-full bg-marigold-100 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#7a5205]">
                              Current
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{step.description}</p>
                        {step.at && step.done ? (
                          <p className="mt-1 text-[12px] font-semibold text-forest-700">
                            {formatDate(step.at, "datetime")} · {timeAgo(step.at)}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* Item */}
          <section className="card p-5 sm:p-6">
            <h3 className="font-display text-xl font-medium text-ink">Item</h3>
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
                    className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                  />
                ) : null}
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/listings/${order.listingId}`}
                  className="font-display text-xl font-medium leading-snug text-ink transition hover:text-forest-700"
                >
                  {order.listingSnapshot.title}
                </Link>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {order.listingSnapshot.location}
                  </span>
                  <span>·</span>
                  <span>{CONDITION_LABELS[order.listingSnapshot.condition]}</span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted">
                  <Store className="h-3.5 w-3.5 text-forest-600" /> Sold by{" "}
                  <span className="font-bold text-ink">{sellerName}</span>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="font-display text-2xl font-semibold tabular-nums text-ink">
                    {formatTaka(order.amount)}
                  </span>
                  <span className="text-[12px] text-muted">· Item price at time of purchase</span>
                </div>
              </div>
            </div>
          </section>

          {/* Delivery details */}
          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-xl font-medium text-ink">
                <MapPin className="h-5 w-5 text-forest-600" /> Delivery details
              </h3>
              {payNow ? (
                <Link
                  href={`/checkout/${order.id}`}
                  className="text-[12.5px] font-bold text-forest underline-offset-2 hover:underline"
                >
                  Edit on checkout
                </Link>
              ) : null}
            </div>
            <div className="mt-3 grid gap-x-8 gap-y-2.5 rounded-2xl border border-line bg-ivory/60 p-4 sm:grid-cols-2">
              <DetailRow label="Recipient" value={delivery.fullName || "—"} />
              <DetailRow label="Phone" value={delivery.phone || "—"} />
              <DetailRow label="City / town" value={delivery.city || "—"} />
              <DetailRow label="Note" value={delivery.note || "None"} />
              <div className="sm:col-span-2">
                <DetailRow label="Address" value={delivery.address || "—"} />
              </div>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              Only you and {sellerName} can see these delivery details.
            </p>
          </section>

          {/* Review */}
          {order.status === "delivered" || order.review ? (
            <section id="review" className="card p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-display text-xl font-medium text-ink">
                <MessageSquare className="h-5 w-5 text-forest-600" /> Your review
              </h3>

              {order.review ? (
                <div className="mt-3 rounded-2xl border border-forest/20 bg-forest-50/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars rating={order.review.rating} size="md" />
                    <span className="text-[12px] font-semibold text-forest-700">Published review</span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink/85">{order.review.comment}</p>
                  <p className="mt-3 text-[12px] text-muted">
                    Reviewed {order.review.id ? `for order #${order.id.slice(-6).toUpperCase()}` : ""} · Thank you for
                    helping the community.
                  </p>
                </div>
              ) : order.canReview ? (
                <form onSubmit={handleReviewSubmit} noValidate className="mt-3">
                  <p className="text-[13.5px] leading-relaxed text-muted">
                    How was your experience with <strong className="font-bold text-ink">{sellerName}</strong> and the
                    item? Your honest rating helps other buyers shop with confidence.
                  </p>

                  <Field label="Your rating" error={reviewErrors.rating} className="mt-4" required>
                    <div className="flex flex-wrap items-center gap-3">
                      <StarRatingInput
                        value={review.rating}
                        onChange={(value) => {
                          setReview((current) => ({ ...current, rating: value }));
                          setReviewErrors((current) => ({ ...current, rating: undefined, form: undefined }));
                        }}
                        disabled={submittingReview}
                      />
                      <span className="text-[13px] font-semibold text-muted">
                        {review.rating === 0
                          ? "Tap a star to rate"
                          : ["", "Poor", "Fair", "Good", "Very good", "Excellent"][review.rating]}
                      </span>
                    </div>
                  </Field>

                  <Field
                    label="Your review"
                    htmlFor="review-comment"
                    error={reviewErrors.comment}
                    hint={`${review.comment.trim().length}/1000 characters · minimum 3`}
                    className="mt-4"
                    required
                  >
                    <Textarea
                      id="review-comment"
                      rows={4}
                      value={review.comment}
                      onChange={(event) => {
                        setReview((current) => ({ ...current, comment: event.target.value }));
                        setReviewErrors((current) => ({ ...current, comment: undefined, form: undefined }));
                      }}
                      placeholder="Was the item as described? How was the communication and handover?"
                      maxLength={1000}
                      invalid={Boolean(reviewErrors.comment)}
                      disabled={submittingReview}
                    />
                  </Field>

                  {reviewErrors.form ? (
                    <Notice tone="danger" className="mt-3">
                      {reviewErrors.form}
                    </Notice>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[12px] text-muted">Reviews are public and cannot be edited after posting.</p>
                    <Button type="submit" loading={submittingReview} disabled={submittingReview}>
                      {!submittingReview ? <Star className="h-4 w-4" /> : null}
                      {submittingReview ? "Posting review…" : "Post review"}
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Reviews unlock once this order is marked delivered. Confirm delivery to share your experience.
                </p>
              )}
            </section>
          ) : null}
        </div>

        {/* Aside */}
        <aside className="space-y-4 lg:sticky lg:top-[124px]">
          <section className="card overflow-hidden">
            <div className="border-b border-line bg-ivory/70 px-5 py-3.5">
              <h3 className="font-display text-xl font-medium text-ink">Payment summary</h3>
            </div>
            <div className="space-y-4 p-5">
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Item price</dt>
                  <dd className="font-semibold tabular-nums text-ink">{formatTaka(order.amount)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Delivery</dt>
                  <dd className="font-semibold text-forest-700">Arranged with seller</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-line pt-3">
                  <dt className="font-display text-lg font-medium text-ink">Total</dt>
                  <dd className="font-display text-2xl font-semibold tabular-nums text-ink">
                    {formatTaka(order.amount)}
                  </dd>
                </div>
              </dl>

              {order.payment ? (
                <div className="space-y-2 rounded-2xl border border-line bg-ivory/60 p-3.5 text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Method</span>
                    <span className="font-bold capitalize text-ink">{order.payment.method}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Transaction</span>
                    <span className="truncate font-mono text-[11.5px] font-semibold text-ink" title={order.payment.transactionId}>
                      {order.payment.transactionId}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Paid on</span>
                    <span className="font-semibold text-ink">
                      {formatDate(order.paidAt ?? order.payment.createdAt, "datetime")}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadReceipt}
                    className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-forest/25 bg-paper px-4 text-[13px] font-bold text-forest transition hover:bg-forest-50"
                  >
                    <Download className="h-4 w-4" /> Download receipt (PDF)
                  </button>
                </div>
              ) : null}

              {payNow ? (
                <div className="space-y-2">
                  <ButtonLink href={`/checkout/${order.id}`} size="lg" className="w-full">
                    <CreditCard className="h-[18px] w-[18px]" /> Complete payment
                  </ButtonLink>
                  <Button
                    variant="ghost"
                    size="md"
                    className="w-full text-chili hover:bg-chili-100/60"
                    onClick={() => setConfirmCancel(true)}
                    disabled={cancelling}
                  >
                    Cancel order
                  </Button>
                  <p className="text-center text-[11.5px] leading-relaxed text-muted">
                    Paying opens Stripe&apos;s secure checkout. No card details touch our servers.
                  </p>
                </div>
              ) : null}

              {order.status === "shipped" ? (
                <div className="space-y-2">
                  <Button size="lg" className="w-full" onClick={() => setConfirmDeliver(true)} disabled={delivering}>
                    <PackageCheck className="h-[18px] w-[18px]" /> Confirm delivery
                  </Button>
                  <p className="text-center text-[11.5px] leading-relaxed text-muted">
                    Only confirm once you&apos;ve received the item in hand.
                  </p>
                </div>
              ) : null}

              {order.status === "delivered" && order.canReview && !order.review ? (
                <a
                  href="#review"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-marigold px-5 text-sm font-semibold text-ink transition hover:bg-marigold-600"
                >
                  <Star className="h-4 w-4" /> Leave a review
                </a>
              ) : null}

              {order.status === "confirmed" ? (
                <p className="flex items-start gap-2 rounded-2xl border border-dashed border-forest/25 bg-forest-50/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink/80">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  The seller will ship or arrange handover soon. You&apos;ll get a notification the moment it&apos;s
                  marked shipped.
                </p>
              ) : null}

              {(order.status === "cancelled" || refunded) && !payNow ? (
                <div className="space-y-2">
                  <ButtonLink href={`/listings/${order.listingId}`} variant="outline" className="w-full">
                    Back to the listing
                  </ButtonLink>
                  <ButtonLink href="/listings" variant="ghost" className="w-full">
                    Browse similar items
                  </ButtonLink>
                </div>
              ) : null}
            </div>
          </section>

          <section className="card p-5">
            <h3 className="flex items-center gap-2 font-display text-lg font-medium text-ink">
              <TriangleAlert className="h-4 w-4 text-marigold-600" /> Need help with this order?
            </h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
              Our support team can help with payments, refunds or delivery questions.
            </p>
            <Link
              href={`/contact?subject=${encodeURIComponent(`Help with order #${order.id.slice(-6).toUpperCase()}`)}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-forest underline-offset-2 hover:underline"
            >
              Contact support
            </Link>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDeliver}
        title="Confirm you received this item?"
        description="This tells the seller the order is complete and unlocks your review. Only confirm after the item is in your hands."
        confirmLabel={delivering ? "Confirming…" : "Yes, I received it"}
        cancelLabel="Not yet"
        loading={delivering}
        onConfirm={handleDeliver}
        onClose={() => setConfirmDeliver(false)}
      >
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-ivory/60 p-3">
          <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-sand">
            {order.listingSnapshot.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={order.listingSnapshot.image} alt="" className="h-full w-full object-cover" />
            ) : null}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-medium text-ink">{order.listingSnapshot.title}</p>
            <p className="text-[12.5px] text-muted">{formatTaka(order.amount)} · from {sellerName}</p>
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        description="No payment has been taken. The item will be released for other buyers and your reservation will end."
        confirmLabel={cancelling ? "Cancelling…" : "Yes, cancel order"}
        cancelLabel="Keep my reservation"
        tone="danger"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-0.5 whitespace-pre-line text-[13.5px] font-semibold leading-relaxed text-ink">{value}</p>
    </div>
  );
}
