import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";

export const metadata: Metadata = {
  title: "Seller profile",
  description: "Manage your seller business name, description, contact info and profile photo.",
};

export default function SellerProfilePage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <ProfileEditor mode="seller" />
    </DashboardPage>
  );
}
