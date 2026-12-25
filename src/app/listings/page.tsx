import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowseClient } from "@/components/listings/BrowseClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Browse listings",
  description:
    "Browse verified pre-loved electronics, furniture, books, fashion and more on Bechedaw.com. Filter by category, condition, price and location.",
};

export default function ListingsPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading listings…" />}>
      <BrowseClient />
    </Suspense>
  );
}
