import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingDetailClient } from "@/components/listings/ListingDetailClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Listing details",
  description:
    "View verified pre-loved item details, seller rating and secure checkout on Bechedaw.com.",
};

export default function ListingDetailPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading listing…" />}>
      <ListingDetailClient />
    </Suspense>
  );
}
