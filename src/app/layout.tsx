import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { Suspense } from "react";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Providers } from "@/components/providers";
import { SITE } from "@/lib/constants";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  style: ["normal", "italic"],
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Bechedaw.com — Buy and sell pre-loved goods with confidence",
    template: "%s · Bechedaw.com",
  },
  description: SITE.description,
  keywords: [
    "Bechedaw",
    "Bangladesh marketplace",
    "buy and sell",
    "second hand Dhaka",
    "pre-loved",
    "community classifieds",
  ],
  openGraph: {
    title: "Bechedaw.com — Good things deserve a second home",
    description: SITE.description,
    siteName: "Bechedaw.com",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bechedaw.com — Good things deserve a second home",
    description: SITE.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#17402D",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ivory text-ink">
        <Providers>
          <a
            href="#main-content"
            className="sr-only z-[200] rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <Suspense fallback={<div className="h-[105px] border-b border-line bg-ivory" aria-hidden="true" />}>
            <Header />
          </Suspense>
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <AssistantWidget />
        </Providers>
      </body>
    </html>
  );
}
