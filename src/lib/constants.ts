import type { ListingCondition } from "./types";

export const SITE = {
  name: "Bechedaw",
  domain: "Bechedaw.com",
  tagline: "Good things deserve a second home.",
  description:
    "Bechedaw.com is a community marketplace for pre-loved electronics, furniture, books and more — every seller verified, every listing reviewed, every payment protected.",
  email: "hello@bechedaw.com",
  phone: "+880 1700-000000",
  address: "Dhanmondi, Dhaka 1205, Bangladesh",
} as const;

export const CONDITIONS: Array<{ value: ListingCondition; label: string; hint: string }> = [
  { value: "new", label: "Brand new", hint: "Unused, with tags or original packaging" },
  { value: "like-new", label: "Like new", hint: "Barely used, no noticeable flaws" },
  { value: "used", label: "Gently used", hint: "Normal signs of use, fully working" },
  { value: "refurbished", label: "Refurbished", hint: "Repaired or restored professionally" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
] as const;

export const DHAKA_AREAS = [
  "Dhanmondi, Dhaka",
  "Gulshan, Dhaka",
  "Banani, Dhaka",
  "Uttara, Dhaka",
  "Mirpur, Dhaka",
  "Mohammadpur, Dhaka",
  "Bashundhara R/A, Dhaka",
  "Khulshi, Chattogram",
  "Sylhet",
  "Khulna",
  "Rajshahi",
  "Cox's Bazar",
] as const;

export const ASSISTANT_STARTERS = [
  "Find me a phone under ৳30,000",
  "I need a sofa for a small flat",
  "How does buying on Bechedaw work?",
  "What laptops are available?",
] as const;

export const HOW_IT_WORKS_BUYER = [
  {
    step: "01",
    title: "Find something you love",
    text: "Browse verified listings by category, budget or neighbourhood — or ask the Bechedaw Assistant to narrow things down for you.",
  },
  {
    step: "02",
    title: "Reserve and pay securely",
    text: "Tap Buy Now to reserve the item for 20 minutes. Confirm your delivery details and pay through Stripe's encrypted checkout.",
  },
  {
    step: "03",
    title: "Receive, confirm, review",
    text: "The seller ships or arranges handover. Once it arrives, confirm delivery and leave an honest review to help the next buyer.",
  },
] as const;

export const HOW_IT_WORKS_SELLER = [
  {
    step: "01",
    title: "Apply to sell",
    text: "Create a seller account and share a few details about what you sell plus your NID so an admin can verify you.",
  },
  {
    step: "02",
    title: "List with honest details",
    text: "Add clear photos, a fair price and the small flaws too. Every listing is reviewed by a human before it goes live.",
  },
  {
    step: "03",
    title: "Sell and get paid",
    text: "When a buyer pays, you get notified instantly. Ship or hand over the item, mark it delivered, and keep your reviews glowing.",
  },
] as const;
