import type { Metadata } from "next";
import { Suspense } from "react";
import { UnauthorizedClient } from "@/components/pages/UnauthorizedClient";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Unauthorized",
  description: "You don't have permission to view this page on Bechedaw.com.",
};

export default function UnauthorizedPage() {
  return (
    <Suspense fallback={<PageLoading label="Checking your account…" />}>
      <UnauthorizedClient />
    </Suspense>
  );
}
