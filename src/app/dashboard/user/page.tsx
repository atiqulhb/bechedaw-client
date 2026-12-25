import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { UserOverview } from "@/components/dashboard/user/UserOverview";

export const metadata: Metadata = {
  title: "Buyer dashboard",
  description: "Track your Bechedaw orders, wishlist, reviews and seller application from one place.",
};

export default function UserDashboardPage() {
  return (
    <DashboardPage area="user" allow={["user", "seller"]}>
      <UserOverview />
    </DashboardPage>
  );
}
