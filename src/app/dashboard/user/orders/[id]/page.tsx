import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { UserOrderDetail } from "@/components/dashboard/user/UserOrderDetail";

export const metadata: Metadata = {
  title: "Order details",
  description: "View payment, delivery progress and leave a review for your Bechedaw order.",
};

export default function UserOrderDetailPage() {
  return (
    <DashboardPage area="user" allow={["user", "seller"]}>
      <UserOrderDetail />
    </DashboardPage>
  );
}
