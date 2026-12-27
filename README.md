# Bechedaw.com — Client (Next.js)

**Bechedaw.com** is a full-stack, role-based community marketplace for buying and selling pre-owned goods in Bangladesh. It replaces chaotic social media buy-and-sell groups with verified sellers, human-moderated listings, structured search, Stripe-protected checkout, verified reviews, MongoDB aggregation analytics, and an AI-powered shopping assistant.

- **Live URL:** `https://your-live-client-url.example` *(replace after deployment)*
- **API Base URL:** `https://your-live-server-url.example/api` *(replace after deployment)*
- **Client Repository:** `https://github.com/atiqulhb/bechedaw-client`
- **Server Repository:** `https://github.com/atiqulhb/bechedaw-server`

## Key Features

- **Editorial Marketplace UI:** Unique forest-green, ivory, and marigold visual identity with responsive layouts across mobile, tablet, and desktop.
- **Role-Based Access Control (Admin / Seller / Buyer):** Protected dashboard routes backed by BetterAuth sessions and JWT verification on the Express API.
- **Seller Verification Flow:** Visitors can register directly as a seller (`pending`) or existing buyers can apply from **Become a Seller** with NID/supporting document upload.
- **Moderated Listings:** Approved sellers create and edit listings; every new or updated item enters `pending` review before appearing publicly.
- **Advanced Search, Filters, Sorting & Pagination:** Backend-driven MongoDB queries for keyword search, category, min/max price, condition, location, sort order (`newest`, `price_asc`, `price_desc`, `popular`), and pagination.
- **Stripe Checkout & Receipts:** Atomic 20-minute reservations, server-side payment verification, duplicate payment protection, and printable/PDF payment receipts.
- **Delivered-Order Reviews:** Only buyers with delivered orders can leave a rating and review (once per order).
- **Bechedaw AI Shopping Assistant:** Floating conversational chat powered by Google Gemini on the backend, grounded strictly in live marketplace listings.
- **MongoDB Aggregation Dashboards:** Live analytics charts and breakdowns for Buyer, Seller, and Admin dashboards.
- **Animations & UX:** Smooth Framer Motion entrance and scroll-reveal animations, skeleton loaders, toast notifications, and custom 404 / Unauthorized pages.
- **Profile Management:** Buyers and approved sellers can update their name, profile photo (Cloudinary upload or URL), phone, address, and business details.
- **Newsletter, Contact & Terms:** Responsive navbar with search bar and account dropdown, footer with the new X logo, newsletter UI, contact form, and Terms of Service page.

## Test Credentials (Seeded Data)

Default seed credentials configured in `server/.env.example`:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@bechedaw.com` | `Admin@1234` | Full platform moderation & analytics |
| **Approved Seller** | `seller@bechedaw.com` | `Seller@1234` | Can create listings, fulfil sales & buy items |
| **Buyer (User)** | `buyer@bechedaw.com` | `Buyer@1234` | Can browse, buy, review & apply to sell |
| **Pending Seller** | `pending@bechedaw.com` | `Pending@1234` | Restricted from seller-only features until approved |

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
NEXT_PUBLIC_API_URL=http://localhost:5050/api
NEXT_PUBLIC_APP_URL=http://localhost:3000

BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=replace_with_a_long_random_secret
MONGODB_URI=mongodb://127.0.0.1:27017/bechedaw
```

> `BETTER_AUTH_URL` must exactly match the Express server's `BETTER_AUTH_URL` (used for JWT issuer/audience verification).

## Getting Started

```bash
npm install
npm run dev
```

Build and run for production:

```bash
npm run build
npm start
```

## NPM Packages Used

**Dependencies**
- `next` — App Router React framework
- `react` & `react-dom` — UI library
- `better-auth` & `@better-auth/mongo-adapter` — Authentication, sessions, and JWT/JWKS plugin
- `mongodb` — MongoDB driver for BetterAuth adapter
- `framer-motion` — Smooth UI entrance, hover, and scroll animations
- `lucide-react` — Icon set
- `zod` — Schema validation

**Dev Dependencies**
- `typescript`, `@types/node`, `@types/react`, `@types/react-dom`
- `tailwindcss` & `@tailwindcss/turbopack`
- `eslint` & `eslint-config-next`
