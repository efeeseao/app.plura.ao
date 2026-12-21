import { ArrowRight01Icon, Megaphone01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { Loading, RowsSkeleton, Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { AnnouncementRow, KindBadge } from "@/features/announcements/announcement-row";
import { recentAnnouncements, supportContext } from "@/features/announcements/queries";
import { announcementKinds } from "@/features/announcements/rules";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import { Columns, ProjectShell } from "@/features/projects/page-shell";
import { pageNumber } from "@/lib/pagination";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);
  return pageMeta({
    locale,
    title: t("Anúncios"),
    description: t(
      "O que os projectos da Plura anunciaram: apresentações, primeiras versões e actualizações importantes.",
    ),
    path: "/anuncios",
  });
}

async function Feed({ searchParams }: Pick<PageProps<"/[lang]/anuncios">, "searchParams">) {
  const t = await getTranslations();

  const params = await searchParams;
  const kind = announcementKinds.find(({ value }) => value === params.tipo)?.value;
  const result = await recentAnnouncements(pageNumber(params), kind);
  const announcements = result.items;
  const context = await supportContext(announcements.map((announcement) => announcement.id));
  return (
    <>
      <nav aria-label={t("Tipos de anúncio")} className="-mt-3 flex flex-wrap gap-2">
        <Button asChild size="sm" variant={kind ? "outline" : "default"} className="min-h-9">
          <Link href="/anuncios" aria-current={kind ? undefined : "true"}>
            {t("Todos")}
          </Link>
        </Button>
        {announcementKinds.map(({ value, label }) => (
          <Button
            key={value}
            asChild
            size="sm"
            variant={kind === value ? "default" : "outline"}
            className="min-h-9"
          >
            <Link
              href={`/anuncios?tipo=${value}`}
              aria-current={kind === value ? "true" : undefined}
            >
              {t(label)}
            </Link>
          </Button>
        ))}
      </nav>
      {announcements.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card px-5 py-10 text-center">
          <HugeiconsIcon
            icon={Megaphone01Icon}
            className="mx-auto mb-3 size-7 text-muted-foreground"
            aria-hidden
          />
          <p className="text-muted-foreground">
            {kind ? t("Ainda não há anúncios deste tipo.") : t("Ainda não há anúncios.")}
          </p>
          {kind && (
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href="/anuncios">{t("Ver todos os anúncios")}</Link>
            </Button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <AnnouncementRow announcement={announcement} context={context} inFeed />
            </li>
          ))}
        </ul>
      )}
      <ListPagination
        path="/anuncios"
        params={params}
        pagination={result}
        anchor="anuncios-recentes"
        className="mt-0"
      />
    </>
  );
}

async function About() {
  const t = await getTranslations();

  return (
    <>
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-lg font-bold tracking-tight">{t("O que é um anúncio")}</h2>
        <p className="mt-2 text-sm text-pretty text-muted-foreground">
          {t(
            "Publicar um projecto dá-lhe uma página permanente. Anunciar é à parte: é dizer à comunidade que há algo de novo, e é o que põe o projecto no ranking da semana.",
          )}
        </p>
        <dl className="mt-4 flex flex-col gap-3 border-t pt-4 text-sm">
          {announcementKinds.map((kind) => (
            <div key={kind.value}>
              <dt>
                <KindBadge kind={kind.value} />
              </dt>
              <dd className="mt-1 text-pretty text-muted-foreground">{t(kind.hint)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-lg font-bold tracking-tight">{t("Tem um projecto?")}</h2>
        <p className="mt-2 text-sm text-pretty text-muted-foreground">
          {t("Cada projecto publicado pode fazer um anúncio por semana.")}
        </p>
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link href="/projectos/meus">
            {t("Os meus projectos")}
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
          </Link>
        </Button>
      </section>
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[lang]/anuncios">) {
  const t = await getTranslations();

  return (
    <ProjectShell>
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-lime/35 sm:size-14">
            <HugeiconsIcon icon={Megaphone01Icon} className="size-6" aria-hidden />
          </span>
          <div>
            <h1 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("Anúncios")}
            </h1>
            <p className="mt-1 max-w-prose text-pretty text-muted-foreground">
              {t("O que os projectos têm de novo, do mais recente para o mais antigo.")}
            </p>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href="/ranking">
            {t("Ver ranking")}
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
          </Link>
        </Button>
      </header>
      <Columns asideLabel={t("Sobre os anúncios")} aside={<About />}>
        <h2
          id="anuncios-recentes"
          className="scroll-mt-6 font-heading text-xl font-bold tracking-tight"
        >
          {t("Anúncios recentes")}
        </h2>
        <Suspense
          fallback={
            <Loading className="-mt-3 space-y-5">
              <Skeleton className="h-9 w-72 max-w-full" />
              <div className="rounded-2xl border bg-card p-5">
                <RowsSkeleton rows={3} />
              </div>
            </Loading>
          }
        >
          <Feed searchParams={searchParams} />
        </Suspense>
      </Columns>
    </ProjectShell>
  );
}
