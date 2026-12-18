import { Suspense } from "react";

import { ListPagination } from "@/components/list-pagination";
import { inviteCreators, removeInvite } from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { AdminFallback, AdminHeading, Empty, Panel, Tag } from "@/features/admin/ui";
import { InviteForm } from "@/features/launch/invite-form";
import { isBeforeLaunch } from "@/features/launch/rules";
import { launchDate } from "@/features/launch/settings";
import { db } from "@/lib/db";
import { pageNumber, paginate } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Convites · Administração · Plura" };

const when = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

async function Content({ searchParams }: Pick<PageProps<"/admin/convites">, "searchParams">) {
  await requireStaff("admin");
  const params = await searchParams;
  const database = db();
  const [result, launch, joined] = await Promise.all([
    paginate(
      pageNumber(params),
      () => database.earlyAccess.count(),
      (window) =>
        database.earlyAccess.findMany({
          ...window,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        }),
    ),
    launchDate(),
    database.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS "count" FROM "early_access" e
      WHERE EXISTS (SELECT 1 FROM "user" u WHERE LOWER(u."email") = e."email")
    `,
  ]);
  const { items: invites, total } = result;
  // Which of the invited already have an account, and whether they published anything.
  const accounts = await db().user.findMany({
    where: { email: { in: invites.map((invite) => invite.email) } },
    select: { email: true, _count: { select: { projects: true } } },
  });
  const byEmail = new Map(accounts.map((account) => [account.email.toLowerCase(), account]));
  const beforeLaunch = isBeforeLaunch(launch, new Date());
  return (
    <>
      <AdminHeading title="Convites">
        Os primeiros criadores: quem pode criar conta e usar o site antes da abertura ao público.
      </AdminHeading>
      <Panel>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {beforeLaunch
            ? "O site ainda não abriu. Só a equipa e os endereços convidados aqui conseguem criar conta e entrar."
            : "O site está aberto a todos, por isso os convites já não mudam nada. Ficam aqui como registo de quem entrou primeiro."}
        </p>
        <div className="mt-4">
          <InviteForm action={inviteCreators} />
        </div>
      </Panel>
      {invites.length === 0 ? (
        <div className="mt-4">
          <Empty>Ainda ninguém foi convidado.</Empty>
        </div>
      ) : (
        <Panel className="mt-4">
          <p className="text-sm text-muted-foreground">
            {total === 1 ? "1 convite" : `${total} convites`}, {joined[0]?.count ?? 0} com conta
            criada.
          </p>
          <ul className="mt-3 flex flex-col divide-y" data-invites="list">
            {invites.map((invite) => {
              const account = byEmail.get(invite.email);
              const projects = account?._count.projects ?? 0;
              return (
                <li
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="break-all">{invite.email}</p>
                    <p className="text-sm text-muted-foreground">
                      Convidado a {when.format(invite.createdAt)}
                      {invite.sentAt ? ", email enviado" : ", sem email"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {account ? (
                      <Tag tone="good">
                        {projects === 0
                          ? "Com conta"
                          : projects === 1
                            ? "Com conta, 1 projecto"
                            : `Com conta, ${projects} projectos`}
                      </Tag>
                    ) : (
                      <Tag tone="plain">Por registar</Tag>
                    )}
                    <DecisionForm
                      action={removeInvite}
                      fields={{ id: invite.id }}
                      label="Retirar"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <ListPagination path="/admin/convites" params={params} pagination={result} />
        </Panel>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/convites">) {
  return (
    <Suspense fallback={<AdminFallback />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
