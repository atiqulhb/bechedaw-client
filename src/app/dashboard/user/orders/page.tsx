import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { UserOrders } from "@/components/dashboard/user/UserOrders";

export const metadata: Metadata = {
  title: "My orders",
  description: "Follow every Bechedaw order from reservation and payment through shipping and delivery.",
};

export default function UserOrdersPage() {
  return (
    <DashboardPage area="user" allow={["user", "seller"]}>
      <UserOrders />
    </DashboardPage>
  );
}
