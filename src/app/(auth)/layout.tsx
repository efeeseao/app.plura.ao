import Link from "next/link";
import { type ReactNode } from "react";

import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10 sm:py-16">
      <Link
        href="/"
        className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Logo interactive className="text-3xl" />
      </Link>
      <main className="mt-8 w-full max-w-md sm:mt-10">{children}</main>
    </div>
  );
}
