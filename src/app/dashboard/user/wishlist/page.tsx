import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { UserWishlist } from "@/components/dashboard/user/UserWishlist";

export const metadata: Metadata = {
  title: "My wishlist",
  description: "Items you've saved on Bechedaw.com while deciding.",
};

export default function UserWishlistPage() {
  return (
    <DashboardPage area="user" allow={["user", "seller"]}>
      <UserWishlist />
    </DashboardPage>
  );
}
