import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { UserOrders } from "@/components/dashboard/user/UserOrders";

export const metadata: Metadata = {
  title: "My purchases",
  description: "Track items you have bought on Bechedaw.com as a buyer.",
};

export default function SellerPurchasesPage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <UserOrders />
    </DashboardPage>
  );
}
