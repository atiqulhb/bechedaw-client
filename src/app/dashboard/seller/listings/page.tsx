import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerListings } from "@/components/dashboard/seller/SellerListings";

export const metadata: Metadata = {
  title: "My listings",
  description: "Manage your Bechedaw listings, follow moderation and edit or remove items.",
};

export default function SellerListingsPage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <SellerListings />
    </DashboardPage>
  );
}
