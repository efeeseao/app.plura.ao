import { io } from "next/cache";
import { Suspense } from "react";

import { ListPagination } from "@/components/list-pagination";
import { DecisionForm } from "@/features/admin/decision-form";
import { Actions, AdminFallback, AdminHeading, Empty, Fold, Panel, Tag } from "@/features/admin/ui";
import { lastDays } from "@/features/metrics/rules";
import { deletePromotion, deleteSponsor, setPromotionActive } from "@/features/promotions/actions";
import { PromotionForm, SponsorForm } from "@/features/promotions/forms";
import { adminPromotions, noReach, type Reach, reachOf } from "@/features/promotions/queries";
import {
  clickRate,
  dayOf,
  lastDayOf,
  promotionStatus,
  slotLabel,
  slots,
  sponsoredLabel,
  statusLabels,
} from "@/features/promotions/rules";
import { categoryGroups, categoryName } from "@/lib/categories";
import { env } from "@/lib/env";
import { pageNumber } from "@/lib/pagination";
import { requireStaff } from "@/lib/session";

const dayFormat = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

const tones = { running: "good", scheduled: undefined, paused: "bad", ended: "bad" } as const;

const number = (value: number) => value.toLocaleString("pt-PT");

/** How many people saw and clicked one promotion or sponsor. */
function ReachTable({ reach }: { reach: Reach }) {
  const periods = [
    { label: "7 dias", key: "week" },
    { label: "30 dias", key: "month" },
    { label: "Total", key: "total" },
  ] as const;
  return (
    <table className="mt-3 w-full max-w-md text-left text-sm tabular-nums" data-reach>
      <thead>
        <tr className="border-b text-muted-foreground">
          <td />
          {periods.map((period) => (
            <th key={period.key} scope="col" className="py-1.5 text-right font-medium">
              {period.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="border-b">
          <th scope="row" className="py-1.5 font-medium">
            Pessoas que viram
          </th>
          {periods.map((period) => (
            <td key={period.key} className="py-1.5 text-right">
              {number(reach.views[period.key])}
            </td>
          ))}
        </tr>
        <tr className="border-b">
          <th scope="row" className="py-1.5 font-medium">
            Cliques
          </th>
          {periods.map((period) => (
            <td key={period.key} className="py-1.5 text-right">
              {number(reach.clicks[period.key])}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row" className="py-1.5 font-medium">
            Taxa de cliques
          </th>
          {periods.map((period) => (
            <td key={period.key} className="py-1.5 text-right">
              {clickRate(reach.views[period.key], reach.clicks[period.key]) || "sem dados"}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/admin/publicidade">, "searchParams">) {
  await requireStaff("admin");
  await io();
  const now = new Date();
  const today = dayOf(now);
  const uploads = Boolean(env().UPLOADTHING_TOKEN);
  const days = lastDays(today, 30);
  const params = await searchParams;
  const { promotions, sponsors } = await adminPromotions(
    pageNumber(params),
    pageNumber(params, "pagina-patrocinadores"),
  );
  const reach = await reachOf(
    [...promotions.items, ...sponsors.items].map(({ id }) => id),
    {
      week: days.at(-7) ?? today,
      month: days[0] ?? today,
    },
  );
  const categories = categoryGroups.flatMap((group) =>
    group.categories.map((category) => ({ key: category.key, name: category.name })),
  );

  return (
    <>
      <section aria-labelledby="espacos">
        <h2 id="espacos" className="font-heading text-xl font-bold tracking-tight">
          Espaços
        </h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
          {slots.map((slot) => (
            <li key={slot.value}>
              <span className="font-medium text-foreground">{slot.label}.</span> {slot.hint}
            </li>
          ))}
        </ul>
        <Panel className="mt-4">
          <h3 className="font-heading text-lg font-semibold">Nova publicidade</h3>
          <div className="mt-4">
            <PromotionForm today={today} uploads={uploads} />
          </div>
        </Panel>
      </section>

      <section aria-labelledby="lista" className="mt-10">
        <h2 id="lista" className="font-heading text-xl font-bold tracking-tight">
          Publicidade criada
        </h2>
        {promotions.total === 0 ? (
          <div className="mt-3">
            <Empty>Ainda não há publicidade.</Empty>
          </div>
        ) : (
          <ul className="mt-3 flex flex-col gap-4" data-promotions>
            {promotions.items.map((promotion) => {
              const status = promotionStatus(promotion, now);
              return (
                <li key={promotion.id}>
                  <Panel>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-heading text-lg font-semibold break-words">
                          {promotion.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {sponsoredLabel(promotion) || "Aviso da Plura"} · de{" "}
                          {dayFormat.format(promotion.startsAt)}
                          {promotion.endsAt
                            ? ` a ${dayFormat.format(new Date(promotion.endsAt.getTime() - 1))}`
                            : ", sem fim marcado"}{" "}
                          · posição {promotion.position}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Tag>{slotLabel(promotion.slot)}</Tag>
                        <Tag tone={tones[status]}>{statusLabels[status]}</Tag>
                      </div>
                    </div>
                    {promotion.text && <p className="mt-2 text-sm break-words">{promotion.text}</p>}
                    <p className="mt-2 text-sm break-all text-muted-foreground">{promotion.url}</p>
                    <ReachTable reach={reach.get(promotion.id) ?? noReach()} />
                    <Actions>
                      {status !== "ended" && (
                        <DecisionForm
                          action={setPromotionActive}
                          fields={{ id: promotion.id, active: promotion.active ? "false" : "true" }}
                          label={promotion.active ? "Pôr em pausa" : "Retomar"}
                        />
                      )}
                      <Fold summary="Editar">
                        <PromotionForm
                          today={today}
                          uploads={uploads}
                          promotion={{
                            id: promotion.id,
                            slot: promotion.slot,
                            sponsored: promotion.sponsored,
                            advertiser: promotion.advertiser,
                            title: promotion.title,
                            text: promotion.text,
                            cta: promotion.cta,
                            url: promotion.url,
                            imageUrl: promotion.imageUrl ?? "",
                            imageKey: promotion.imageKey ?? "",
                            startsOn: dayOf(promotion.startsAt),
                            endsOn: promotion.endsAt ? lastDayOf(promotion.endsAt) : "",
                            position: promotion.position,
                          }}
                        />
                      </Fold>
                      <Fold summary="Apagar" danger>
                        <DecisionForm
                          action={deletePromotion}
                          fields={{ id: promotion.id }}
                          label="Apagar de vez"
                          variant="destructive"
                        />
                      </Fold>
                    </Actions>
                  </Panel>
                </li>
              );
            })}
          </ul>
        )}
        <ListPagination
          path="/admin/publicidade"
          params={params}
          pagination={promotions}
          label="Páginas de publicidade"
          anchor="lista"
        />
      </section>

      <section aria-labelledby="patrocinadores" className="mt-10">
        <h2 id="patrocinadores" className="font-heading text-xl font-bold tracking-tight">
          Patrocinadores
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Os da plataforma aparecem no rodapé de todas as páginas e na página Patrocinadores. Os de
          uma categoria aparecem também no topo dessa categoria.
        </p>
        <Panel className="mt-4">
          <h3 className="font-heading text-lg font-semibold">Novo patrocinador</h3>
          <div className="mt-4">
            <SponsorForm categories={categories} uploads={uploads} />
          </div>
        </Panel>
        {sponsors.total > 0 && (
          <ul className="mt-4 flex flex-col gap-4" data-sponsor-list>
            {sponsors.items.map((sponsor) => (
              <li key={sponsor.id}>
                <Panel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg font-semibold break-words">
                        {sponsor.name}
                      </h3>
                      <p className="text-sm break-all text-muted-foreground">{sponsor.url}</p>
                    </div>
                    <Tag>
                      {sponsor.category
                        ? (categoryName(sponsor.category) ?? sponsor.category)
                        : "Plataforma"}
                    </Tag>
                  </div>
                  <ReachTable reach={reach.get(sponsor.id) ?? noReach()} />
                  <Actions>
                    <Fold summary="Editar">
                      <SponsorForm
                        categories={categories}
                        uploads={uploads}
                        sponsor={{
                          id: sponsor.id,
                          name: sponsor.name,
                          url: sponsor.url,
                          logoUrl: sponsor.logoUrl ?? "",
                          logoKey: sponsor.logoKey ?? "",
                          category: sponsor.category ?? "",
                          position: sponsor.position,
                        }}
                      />
                    </Fold>
                    <Fold summary="Retirar" danger>
                      <DecisionForm
                        action={deleteSponsor}
                        fields={{ id: sponsor.id }}
                        label="Retirar de vez"
                        variant="destructive"
                      />
                    </Fold>
                  </Actions>
                </Panel>
              </li>
            ))}
          </ul>
        )}
        <ListPagination
          path="/admin/publicidade"
          params={params}
          pagination={sponsors}
          pageKey="pagina-patrocinadores"
          label="Páginas de patrocinadores"
          anchor="patrocinadores"
        />
      </section>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/admin/publicidade">) {
  return (
    <>
      <AdminHeading title="Publicidade">
        Os espaços pagos do site e os patrocinadores. Conteúdo pago aparece sempre identificado e
        nunca entra no ranking nem muda a ordem dos projectos. Os números contam cada pessoa uma vez
        por dia, quando metade do espaço esteve no ecrã, sem a equipa nem robôs.
      </AdminHeading>
      <Suspense fallback={<AdminFallback />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
