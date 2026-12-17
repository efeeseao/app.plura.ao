import "./globals.css";

import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";

import { OfflineNotice } from "@/components/offline-notice";
import { Toaster } from "@/components/ui/sonner";
import { OriginTracker, PromotionTracker } from "@/features/metrics/beacon";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  // Relative addresses in page metadata (canonical links, share pictures) start here.
  metadataBase: new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3100"),
  title: "Plura",
  description: "Ideias que conectam.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt" className={`${inter.variable} ${manrope.variable}`}>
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
