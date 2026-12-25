import type { Metadata } from "next";
import { AdminReviews } from "@/components/dashboard/admin/AdminReviews";
import { DashboardPage } from "@/components/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Moderate buyer reviews left for Bechedaw sellers after delivered orders.",
};

export default function AdminReviewsPage() {
  return (
    <DashboardPage area="admin" allow={["admin"]}>
      <AdminReviews />
    </DashboardPage>
  );
}
