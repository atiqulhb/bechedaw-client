import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryClient } from "@/components/listings/CategoryClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Category",
  description:
    "Explore verified pre-loved finds by category on Bechedaw.com — every listing reviewed, every payment protected.",
};

export default function CategoryPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading category…" />}>
      <CategoryClient />
    </Suspense>
  );
}
