"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAppSession } from "@/components/providers";
import { PageLoading } from "@/components/ui/Feedback";

/**
 * `/dashboard` has no page of its own — send each visitor to the dashboard
 * that matches their role once the BetterAuth session has loaded.
 */
export function DashboardHomeRedirect() {
  const { user, isLoading } = useAppSession();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/login?next=%2Fdashboard");
      return;
    }
    if (user.role === "admin") {
      router.replace("/dashboard/admin");
      return;
    }
    if (user.role === "seller" && user.sellerStatus === "approved") {
      router.replace("/dashboard/seller");
      return;
    }
    router.replace("/dashboard/user");
  }, [isLoading, user, router]);

  return <PageLoading label="Opening your dashboard…" />;
}
