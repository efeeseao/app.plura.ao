import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { AdminActionMenu } from "@/features/admin/action-menu";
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
  AdminCardGrid,
  AdminCardGridFallback,
  AdminHeading,
  Empty,
  formatDateTime,
  Panel,
  SearchForm,
  Tag,
} from "@/features/admin/ui";
import {
  badgeCatalog,
  heldBadges,
  isProfileVerified,
  manualBadges,
  profileVerification,
} from "@/lib/badges";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

const searchOf = (value: string | string[] | undefined) =>
  typeof value === "string" ? value.trim().slice(0, 80) : "";

async function Users({ searchParams }: Pick<PageProps<"/admin/utilizadores">, "searchParams">) {
  const actor = await requireStaff("admin");
  const params = await searchParams;
  const search = searchOf(params.q);
  const result = await adminUsers(search, pageNumber(params));
  const users = result.items;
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
        <AdminCardGrid>
          {users.map((user) => {
            const self = user.id === actor.id;
            const banned = Boolean(user.bannedAt);
            const verified = isProfileVerified(user.badges);
            const verificationLabel = verified ? "Retirar a verificação" : "Verificar o perfil";
            return (
              <li key={user.id}>
                <Panel className="h-full p-4 wrap-anywhere">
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
                      {verified && <Tag tone="good">{profileVerification.name}</Tag>}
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
                    <div className="mt-4 border-t pt-4">
                      <AdminActionMenu
                        name={user.name}
                        actions={[
                          {
                            label: verificationLabel,
                            description: verified
                              ? `Retira o selo azul do perfil de ${user.name}.`
                              : `Mostra um selo azul junto ao nome de ${user.name} no perfil público.`,
                            content: (
                              <DecisionForm
                                action={setUserBadge}
                                fields={{
                                  id: user.id,
                                  badge: profileVerification.key,
                                  grant: verified ? "false" : "true",
                                }}
                                label={verificationLabel}
                              />
                            ),
                          },
                          {
                            label: user.trusted
                              ? "Retirar a marca de criador de confiança"
                              : "Marcar como criador de confiança",
                            description: user.trusted
                              ? `Os novos projectos de ${user.name} voltam a seguir as regras gerais de revisão.`
                              : `Os novos projectos de ${user.name} passam a ser publicados sem revisão prévia.`,
                            content: (
                              <DecisionForm
                                action={setUserTrusted}
                                fields={{ id: user.id, trusted: user.trusted ? "false" : "true" }}
                                label={
                                  user.trusted
                                    ? "Retirar a marca"
                                    : "Marcar como criador de confiança"
                                }
                              />
                            ),
                          },
                          {
                            label: "Distintivos",
                            description: `Gerir os distintivos atribuídos pela equipa a ${user.name}.`,
                            content: (
                              <div className="flex flex-col gap-2">
                                {manualBadges.map((badge) => {
                                  const has = user.badges.some(
                                    (held) => held.badgeKey === badge.key,
                                  );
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
                            ),
                          },
                          {
                            label: "Mudar o papel",
                            description: `Escolha o papel de ${user.name} na Plura.`,
                            content: (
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
                            ),
                          },
                          user.hiddenAt
                            ? {
                                label: "Repor a conta",
                                description: `O perfil de ${user.name} volta a ficar visível ao público.`,
                                content: (
                                  <DecisionForm
                                    action={setUserHidden}
                                    fields={{ id: user.id, hidden: "false" }}
                                    label="Repor a conta"
                                  />
                                ),
                              }
                            : {
                                label: "Ocultar a conta",
                                description: `O perfil e o conteúdo de ${user.name} deixam de estar visíveis ao público.`,
                                destructive: true,
                                content: (
                                  <DecisionForm
                                    action={setUserHidden}
                                    fields={{ id: user.id, hidden: "true" }}
                                    label="Ocultar a conta"
                                    reason="Motivo para ocultar a conta"
                                    variant="destructive"
                                  />
                                ),
                              },
                          {
                            label: "Banir a conta",
                            description: `${user.name} perde o acesso à conta e todas as suas sessões terminam. A interface não permite reverter o banimento.`,
                            destructive: true,
                            irreversible: true,
                            content: (
                              <DecisionForm
                                action={banUser}
                                fields={{ id: user.id }}
                                label="Banir a conta"
                                reason="Motivo para banir a conta"
                                confirmWord="BANIR"
                                variant="destructive"
                              />
                            ),
                          },
                        ]}
                      />
                    </div>
                  )}
                </Panel>
              </li>
            );
          })}
        </AdminCardGrid>
      )}
      <ListPagination path="/admin/utilizadores" params={params} pagination={result} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/utilizadores">) {
  return (
    <>
      <AdminHeading title="Utilizadores">
        As contas mais recentes, ou as que procurar. Ninguém é sancionado em segredo: a pessoa
        recebe um email com o motivo que escrever. As contas não se apagam por aqui.
      </AdminHeading>
      <Suspense fallback={<AdminCardGridFallback />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </>
  );
}
