import type { Metadata } from "next";
import { BecomeSellerClient } from "@/components/pages/BecomeSellerClient";

export const metadata: Metadata = {
  title: "Become a seller",
  description:
    "Become a verified seller on Bechedaw.com. Apply for free, get verified by an admin, list your items and get paid securely through Stripe.",
};

export default function BecomeSellerPage() {
  return <BecomeSellerClient />;
}
