import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutResultClient } from "@/components/checkout/CheckoutResultClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Payment confirmation",
  description: "We verify your Stripe payment on the server and confirm your Bechedaw order.",
};

export default function CheckoutResultPage() {
  return (
    <Suspense fallback={<PageLoading label="Checking your payment…" />}>
      <CheckoutResultClient />
    </Suspense>
  );
}
