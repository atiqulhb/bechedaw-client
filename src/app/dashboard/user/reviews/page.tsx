import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { UserReviews } from "@/components/dashboard/user/UserReviews";

export const metadata: Metadata = {
  title: "My reviews",
  description: "Ratings and reviews you've written for Bechedaw sellers.",
};

export default function UserReviewsPage() {
  return (
    <DashboardPage area="user" allow={["user", "seller"]}>
      <UserReviews />
    </DashboardPage>
  );
}
