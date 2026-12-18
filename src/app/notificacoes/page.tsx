import { type Metadata } from "next";
import { Suspense } from "react";

import { ListPagination } from "@/components/list-pagination";
import { NotificationList } from "@/features/notifications/notification-list";
import { listNotifications } from "@/features/notifications/queries";
import { KEEP_READ_DAYS } from "@/features/notifications/rules";
import { ProjectFallback, ProjectShell } from "@/features/projects/page-shell";
import { pageNumber } from "@/lib/pagination";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Notificações · Plura",
  robots: { index: false, follow: false },
};

async function Content({ searchParams }: Pick<PageProps<"/notificacoes">, "searchParams">) {
  const user = await requireOnboardedUser();
  const params = await searchParams;
  const result = await listNotifications(user.id, pageNumber(params));
  const { unread, items } = result;
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-5 py-10 text-center text-muted-foreground">
        Ainda não tem notificações. Aparecem aqui os comentários, os apoios, os convites e as
        decisões da equipa que lhe dizem respeito.
      </p>
    );
  }
  return (
    <>
      <NotificationList unread={unread} items={items} />
      <ListPagination path="/notificacoes" params={params} pagination={result} />
      <p className="mt-4 text-sm text-muted-foreground">
        As notificações já lidas são apagadas ao fim de {KEEP_READ_DAYS} dias.
      </p>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/notificacoes">) {
  return (
    <ProjectShell narrow>
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="mb-6 text-center font-heading text-3xl font-extrabold text-balance">
          Notificações
        </h1>
        <Suspense fallback={<ProjectFallback />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </ProjectShell>
  );
}
