import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardHomeRedirect } from "@/components/dashboard/DashboardHomeRedirect";
import { PageLoading } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Open the Bechedaw.com dashboard that matches your account role.",
};

export default function DashboardIndexPage() {
  return (
    <Suspense fallback={<PageLoading label="Opening your dashboard…" />}>
      <DashboardHomeRedirect />
    </Suspense>
  );
}
