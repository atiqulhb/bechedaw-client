import type { ReactNode } from "react";
import {
  CONDITION_SHORT,
  LISTING_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  SELLER_STATUS_LABELS,
  TRANSACTION_STATUS_LABELS,
  cn,
} from "@/lib/format";
import type {
  ListingCondition,
  ListingStatus,
  OrderStatus,
  PaymentStatus,
  SellerStatus,
  TransactionStatus,
} from "@/lib/types";

type Tone = "forest" | "marigold" | "chili" | "sky" | "neutral" | "outline";

const TONES: Record<Tone, string> = {
  forest: "bg-forest-50 text-forest-700 border-forest-100",
  marigold: "bg-marigold-100 text-[#7a5205] border-marigold/30",
  chili: "bg-chili-100 text-chili-600 border-chili/25",
  sky: "bg-sky-100 text-sky border-sky/20",
  neutral: "bg-sand text-ink/75 border-line",
  outline: "bg-transparent text-ink/70 border-line",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  dot = false,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-5 whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" /> : null}
      {children}
    </span>
  );
}

const ORDER_TONES: Record<OrderStatus, Tone> = {
  pending: "marigold",
  confirmed: "sky",
  shipped: "sky",
  delivered: "forest",
  cancelled: "neutral",
  refunded: "chili",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={ORDER_TONES[status] ?? "neutral"} dot>
      {ORDER_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

const PAYMENT_TONES: Record<PaymentStatus, Tone> = {
  unpaid: "neutral",
  paid: "forest",
  failed: "chili",
  refunded: "chili",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={PAYMENT_TONES[status] ?? "neutral"}>{PAYMENT_STATUS_LABELS[status] ?? status}</Badge>;
}

const LISTING_TONES: Record<ListingStatus, Tone> = {
  pending: "marigold",
  active: "forest",
  sold: "neutral",
  rejected: "chili",
};

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return (
    <Badge tone={LISTING_TONES[status] ?? "neutral"} dot>
      {LISTING_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function SellerStatusBadge({ status }: { status: SellerStatus | null | undefined }) {
  if (!status) return <Badge tone="neutral">Buyer</Badge>;
  const tone: Tone = status === "approved" ? "forest" : status === "pending" ? "marigold" : "chili";
  return <Badge tone={tone}>{SELLER_STATUS_LABELS[status] ?? status}</Badge>;
}

const TXN_TONES: Record<TransactionStatus, Tone> = {
  pending: "marigold",
  paid: "forest",
  failed: "chili",
  refunded: "chili",
};

export function TransactionStatusBadge({ status }: { status: TransactionStatus }) {
  return <Badge tone={TXN_TONES[status] ?? "neutral"}>{TRANSACTION_STATUS_LABELS[status] ?? status}</Badge>;
}

export function ConditionBadge({ condition, className }: { condition: ListingCondition; className?: string }) {
  const tone: Tone = condition === "new" ? "forest" : condition === "like-new" ? "sky" : condition === "refurbished" ? "marigold" : "neutral";
  return (
    <Badge tone={tone} className={cn("bg-paper/95 backdrop-blur-sm", className)}>
      {CONDITION_SHORT[condition] ?? condition}
    </Badge>
  );
}
