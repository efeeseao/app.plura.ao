import { Suspense } from "react";

import { Link } from "@/components/link";
import {
  banUser,
  setUserBadge,
  setUserHidden,
  setUserRole,
  setUserTrusted,
} from "@/features/admin/actions";
import { DecisionForm } from "@/features/admin/decision-form";
import { adminUsers } from "@/features/admin/queries";
import { roleLabel, roleOptions } from "@/features/admin/rules";
import {
  Actions,
  AdminFallback,
  AdminHeading,
  Empty,
  Fold,
  formatDateTime,
  Panel,
  SearchForm,
  Tag,
} from "@/features/admin/ui";
import { badgeCatalog, heldBadges, manualBadges } from "@/lib/badges";
import { requireStaff } from "@/lib/session";

const searchOf = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim().slice(0, 80) : "";

async function Users({ searchParams }: Pick<PageProps<"/admin/utilizadores">, "searchParams">) {
  const actor = await requireStaff("admin");
  const search = searchOf((await searchParams).q);
  const users = await adminUsers(search);
  return (
    <>
      <SearchForm
        defaultValue={search}
        label="Procurar uma conta pelo nome ou email"
        placeholder="Nome ou email"
      />
      {users.length === 0 ? (
        <Empty>Nenhuma conta encontrada.</Empty>
      ) : (
        <ul className="flex flex-col gap-4">
          {users.map((user) => {
            const self = user.id === actor.id;
            const banned = Boolean(user.bannedAt);
            return (
              <li key={user.id}>
                <Panel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-heading text-lg font-semibold">
                        {user.profile && !banned ? (
                          <Link
                            href={`/@${user.profile.username}`}
                            className="underline-offset-4 hover:underline"
                          >
                            {user.name}
                          </Link>
                        ) : (
                          user.name
                        )}
                      </h2>
                      <p className="text-sm break-all text-muted-foreground">{user.email}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Conta criada em {formatDateTime(user.createdAt)}.{" "}
                        {user._count.projects === 1
                          ? "1 projecto."
                          : `${user._count.projects} projectos.`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {self && <Tag>A sua conta</Tag>}
                      {user.role !== "user" && <Tag tone="good">{roleLabel(user.role)}</Tag>}
                      {user.trusted && <Tag tone="good">Criador de confiança</Tag>}
                      {heldBadges(user.badges.map((badge) => badge.badgeKey)).map((key) => (
                        <Tag key={key}>{badgeCatalog[key].name}</Tag>
                      ))}
                      {user.hiddenAt && !banned && <Tag tone="bad">Ocultada</Tag>}
                      {banned && <Tag tone="bad">Banida</Tag>}
                    </div>
                  </div>
                  {banned && user.banReason && (
                    <p className="mt-3 text-sm">
                      <span className="font-semibold">Motivo do banimento:</span> {user.banReason}
                    </p>
                  )}
                  {!banned && user.hiddenAt && user.hiddenReason && (
                    <p className="mt-3 text-sm">
                      <span className="font-semibold">Motivo:</span> {user.hiddenReason}
                    </p>
                  )}
                  {!self && !banned && (
                    <Actions>
                      <DecisionForm
                        action={setUserTrusted}
                        fields={{ id: user.id, trusted: user.trusted ? "false" : "true" }}
                        label={
                          user.trusted
                            ? "Retirar a marca de criador de confiança"
                            : "Marcar como criador de confiança"
                        }
                      />
                      <Fold summary="Distintivos">
                        <div className="flex flex-col gap-2">
                          {manualBadges.map((badge) => {
                            const has = user.badges.some((held) => held.badgeKey === badge.key);
                            return (
                              <DecisionForm
                                key={badge.key}
                                action={setUserBadge}
                                fields={{
                                  id: user.id,
                                  badge: badge.key,
                                  grant: has ? "false" : "true",
                                }}
                                label={
                                  has
                                    ? `Retirar o distintivo ${badge.name}`
                                    : `Atribuir o distintivo ${badge.name}`
                                }
                              />
                            );
                          })}
                        </div>
                      </Fold>
                      <Fold summary="Mudar o papel">
                        <div className="flex flex-col gap-2">
                          {roleOptions
                            .filter((option) => option.value !== user.role)
                            .map((option) => (
                              <DecisionForm
                                key={option.value}
                                action={setUserRole}
                                fields={{ id: user.id, role: option.value }}
                                label={`Passar a ${option.label}`}
                              />
                            ))}
                        </div>
                      </Fold>
                      {user.hiddenAt ? (
                        <DecisionForm
                          action={setUserHidden}
                          fields={{ id: user.id, hidden: "false" }}
                          label="Repor a conta"
                        />
                      ) : (
                        <Fold summary="Ocultar a conta">
                          <DecisionForm
                            action={setUserHidden}
                            fields={{ id: user.id, hidden: "true" }}
                            label="Ocultar"
                            reason="Porque é ocultada"
                          />
                        </Fold>
                      )}
                      <Fold summary="Banir a conta" danger>
                        <p className="mb-3 text-sm text-muted-foreground">
                          A conta deixa de poder entrar e todas as sessões terminam. Não há forma de
                          desfazer isto pela interface.
                        </p>
                        <DecisionForm
                          action={banUser}
                          fields={{ id: user.id }}
                          label="Banir"
                          reason="Porque é banida"
                          confirmWord="BANIR"
                          variant="destructive"
                        />
                      </Fold>
                    </Actions>
                  )}
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/utilizadores">) {
  return (
    <>
      <AdminHeading title="Utilizadores">
        As 50 contas mais recentes, ou as que procurar. Ninguém é sancionado em segredo: a pessoa
        recebe um email com o motivo que escrever. As contas não se apagam por aqui.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </>
  );
}
