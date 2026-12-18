import { Suspense } from "react";

export default function ProjectsLayout({ children, votes }: LayoutProps<"/admin/projectos">) {
  return (
    <>
      {children}
      <Suspense fallback={<p className="sr-only">A carregar os votos…</p>}>{votes}</Suspense>
    </>
  );
}
