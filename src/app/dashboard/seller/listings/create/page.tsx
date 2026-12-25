import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard/DashboardPage";
import { SellerListingForm } from "@/components/dashboard/seller/SellerListingForm";

export const metadata: Metadata = {
  title: "Create a listing",
  description: "List an item for sale on Bechedaw.com. Every listing is reviewed by an admin before going live.",
};

export default function SellerListingCreatePage() {
  return (
    <DashboardPage area="seller" allow={["seller"]} requireApprovedSeller>
      <SellerListingForm />
    </DashboardPage>
  );
}
