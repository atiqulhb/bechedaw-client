import type { Metadata } from "next";
import { ContactClient } from "@/components/pages/ContactClient";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Get in touch with the Bechedaw.com team about orders, sellers or anything on the marketplace.",
};

export default function ContactPage() {
  return <ContactClient />;
}
