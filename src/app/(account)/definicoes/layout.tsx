import { type Metadata } from "next";
import { type ReactNode } from "react";

import { SiteHeader } from "@/components/site-header";
import { SettingsNav } from "@/features/profile/settings-nav";

export const metadata: Metadata = {
  title: "Definições · Plura",
  robots: { index: false, follow: false },
};

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Definições</h1>
        <div className="mt-5">
          <SettingsNav />
        </div>
        <div className="mt-6 flex flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
