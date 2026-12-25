import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerSales } from "@/components/dashboard/seller/SellerSales";

export const metadata: Metadata = {
  title: "Sales",
  description: "Track and fulfil orders for your Bechedaw listings.",
};

export default function SellerSalesPage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <SellerSales />
    </DashboardPage>
  );
}
