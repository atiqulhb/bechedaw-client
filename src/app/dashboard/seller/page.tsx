import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerOverview } from "@/components/dashboard/seller/SellerOverview";

export const metadata: Metadata = {
  title: "Seller dashboard",
  description: "Track your listings, moderation and sales on Bechedaw.com.",
};

export default function SellerDashboardPage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <SellerOverview />
    </DashboardPage>
  );
}
