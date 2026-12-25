import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerEditListing } from "@/components/dashboard/seller/SellerEditListing";

export const metadata: Metadata = {
  title: "Edit listing",
  description: "Update your Bechedaw listing. Edits are sent back to an admin for review.",
};

export default function SellerListingEditPage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <SellerEditListing />
    </DashboardPage>
  );
}
