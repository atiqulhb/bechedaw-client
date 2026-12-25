import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerSaleDetail } from "@/components/dashboard/seller/SellerSaleDetail";

export const metadata: Metadata = {
  title: "Sale details",
  description: "View the buyer's delivery details and update fulfilment for your Bechedaw sale.",
};

export default function SellerSaleDetailPage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <SellerSaleDetail />
    </DashboardPage>
  );
}
