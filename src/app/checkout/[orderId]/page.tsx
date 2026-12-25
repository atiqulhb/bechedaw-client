import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Secure checkout",
  description: "Confirm your delivery details and pay securely on Bechedaw.com through Stripe.",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading checkout…" />}>
      <CheckoutClient />
    </Suspense>
  );
}
