import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Baloo_2, Noto_Sans_Devanagari } from "next/font/google";
import { FestivalBanners, SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CookieNotice } from "@/components/layout/cookie-notice";
import { CONSENT_BOOT } from "@/lib/analytics/consent";
import "./globals.css";

// Baloo 2 also covers Devanagari, so Hindi headings match the English ones.
const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin", "latin-ext", "devanagari"],
  weight: ["500", "600", "700"],
});
/** Body-text fallback for Hindi (Atkinson has no Devanagari). Only downloaded when Hindi text is on the page. */
const devanagari = Noto_Sans_Devanagari({ variable: "--font-deva", subsets: ["devanagari"], weight: ["400", "700"] });
const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
});

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: { default: "TraceTots – printable worksheets for ages 3 to 6", template: "%s · TraceTots" },
  description:
    "Free printable tracing, colouring and counting worksheets for children aged 3 to 6. Make a name tracing sheet in seconds.",
  applicationName: "TraceTots",
  verification: {
    other: {
      "p:domain_verify": "5cb9e4bed77da63ee4702cae2b60f313",
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f8fb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} ${atkinson.variable} ${devanagari.variable} h-full antialiased`}>
      <head>
        {/* Google tag (Tag Manager). Consent defaults first: analytics only after "Allow analytics". */}
        <script dangerouslySetInnerHTML={{ __html: CONSENT_BOOT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="focus:bg-sheet sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <Suspense>
          <FestivalBanners />
        </Suspense>
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <CookieNotice />
      </body>
    </html>
  );
}
