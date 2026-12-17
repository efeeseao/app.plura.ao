import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";

import { OfflineNotice } from "@/components/offline-notice";
import { Toaster } from "@/components/ui/sonner";
import { OriginTracker, PromotionTracker } from "@/features/metrics/beacon";
import { themeScript } from "@/features/theme/theme";
import { site } from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  // Relative addresses in page metadata (canonical links, share pictures) start here.
  metadataBase: new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3100"),
  title: site.title,
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: site.locale,
    title: site.title,
    description: site.description,
    images: [{ url: "/og", width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: "summary_large_image" },
  // Set these to prove to a search engine that the site is yours.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

/** The colour of the browser's own bars, for each theme of the device. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1929" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script sets a class here before React arrives, which is not a mismatch to report.
    <html lang="pt" className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <OriginTracker />
        <PromotionTracker />
        <Toaster />
        <OfflineNotice />
        {children}
      </body>
    </html>
  );
}
