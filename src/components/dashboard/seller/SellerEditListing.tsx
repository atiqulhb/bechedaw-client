"use client";

import { useParams } from "next/navigation";
import { SellerListingForm } from "./SellerListingForm";

/** Reads the dynamic listing id on the client and hands it to the shared form. */
export function SellerEditListing() {
  const params = useParams<{ id: string }>();
  const listingId = params?.id;
  if (!listingId) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading listing">
        <div className="skeleton h-10 w-56" />
        <div className="skeleton h-[420px] rounded-2xl" />
      </div>
    );
  }
  return <SellerListingForm listingId={listingId} />;
}
