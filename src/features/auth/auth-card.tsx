import { type ReactNode } from "react";

import { FormSkeleton, Loading } from "@/components/skeleton";

interface AuthCardProps {
  title: string;
  lead?: string;
  children: ReactNode;
  /** The way to the neighbouring page, under the card. */
  footer?: ReactNode;
}

/** The frame every sign-in page shares: a title, the form, and a way out. */
export function AuthCard({ title, lead, children, footer }: AuthCardProps) {
  return (
    <>
      <div className="rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-balance">
          {title}
        </h1>
        {lead && (
          <p className="mt-1.5 text-sm leading-6 text-pretty text-muted-foreground">{lead}</p>
        )}
        <div className="mt-5 flex flex-col gap-4">{children}</div>
      </div>
      {footer && <p className="mt-4 text-center text-sm text-muted-foreground">{footer}</p>}
    </>
  );
}

/** Holds the card's height while the session is being read. */
export function AuthCardFallback() {
  return (
    <Loading>
      <FormSkeleton fields={2} />
    </Loading>
  );
}
