import {
  Calendar03Icon,
  GithubIcon,
  Globe02Icon,
  Linkedin01Icon,
  Location01Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Avatar } from "@/components/avatar";
import { ProfileBadge } from "@/components/badge/profile-badge";
import { VerifiedBadge } from "@/components/badge/verified-badge";
import { JsonLd } from "@/components/json-ld";
import { Link } from "@/components/link";
import { ListPagination } from "@/components/list-pagination";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { recentCommentsOf } from "@/features/comments/queries";
import { commentHref } from "@/features/comments/rules";
import { formatLocale, type Locale, localizedHref } from "@/features/i18n/locale";
import { getTranslations, publicLocale, translations } from "@/features/i18n/server";
import type { Translate } from "@/features/i18n/translate";
import { profileOptions } from "@/features/onboarding/questions";
import { CopyLinkButton } from "@/features/profile/copy-link-button";
import { getPublicProfile, type PublicProfile } from "@/features/profile/queries";
import { USERNAME_MAX } from "@/features/profile/username";
import { ProjectList } from "@/features/projects/project-list";
import { listPublishedProjectsOf, listSupportedProjects } from "@/features/projects/queries";
import { ReportButton } from "@/features/reports/report-button";
import { pageHref, pageNumber } from "@/lib/pagination";
import { provinces } from "@/lib/provinces";
import { hiddenFromSearch, pageMeta } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";
import { profileGraph } from "@/lib/structured-data";

/** The profile behind an address, or nothing when the address cannot be a username. */
async function profileFor(params: Promise<{ username: string }>) {
  const { username } = await params;
  if (username.length > USERNAME_MAX || !/^[a-z0-9_]+$/i.test(username)) {
    return null;
  }
  return getPublicProfile(username);
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/u/[username]">): Promise<Metadata> {
  const locale = await publicLocale();
  const t = translations(locale);

  const profile = await profileFor(params);
  // A hidden profile gives nothing away, not even its name.
  if (!profile || profile.hidden) {
    return { title: t("Perfil não encontrado · Plura"), ...hiddenFromSearch };
  }
  return pageMeta({
    locale,
    title: `${profile.name} (@${profile.username})`,
    description: profile.headline ?? profile.bio ?? t`O perfil de ${profile.name} na Plura.`,
    path: `/@${profile.username}`,
    image: `/og/perfil/${profile.username}`,
    type: "profile",
  });
}

/** Who the profile is about, for search engines and assistants. Never for a hidden one. */
async function ProfileData({ params }: { params: Promise<{ username: string }> }) {
  const profile = await profileFor(params);
  if (!profile || profile.hidden) {
    return null;
  }
  return (
    <JsonLd
      data={profileGraph({
        ...profile,
        links: [profile.websiteUrl, profile.githubUrl, profile.linkedinUrl],
      })}
    />
  );
}

const monthYear = (locale: Locale) =>
  new Intl.DateTimeFormat(formatLocale(locale), { month: "long", year: "numeric" });

function placeOf(
  t: Translate,
  locale: Locale,
  location: NonNullable<PublicProfile["location"]>,
): string | null {
  if (location.residence === "angola") {
    const province = provinces.find((item) => item.key === location.province);
    return province ? `${province.name}, Angola` : "Angola";
  }
  if (location.country) {
    const country = new Intl.DisplayNames(formatLocale(locale), { type: "region" }).of(
      location.country.toUpperCase(),
    );
    return country ? `${country} · ${t("diáspora")}` : t("Na diáspora");
  }
  return t("Na diáspora");
}

const links = [
  { field: "websiteUrl", label: "Site", icon: Globe02Icon },
  { field: "githubUrl", label: "GitHub", icon: GithubIcon },
  { field: "linkedinUrl", label: "LinkedIn", icon: Linkedin01Icon },
] as const;

/** The owner edits the profile; anyone else can report it. */
async function ViewerActions({ userId }: { userId: string }) {
  const t = await getTranslations();

  const user = await getCurrentUser();
  if (user?.id !== userId) {
    return (
      <ReportButton
        targetType="profile"
        targetId={userId}
        signedIn={user?.onboarded === true}
        signInHref={user ? "/boas-vindas" : "/entrar"}
      />
    );
  }
  return (
    <Button asChild>
      <Link href="/definicoes/perfil">
        <HugeiconsIcon icon={PencilEdit02Icon} />
        {t("Editar perfil")}
      </Link>
    </Button>
  );
}

async function Profile({ params, searchParams }: PageProps<"/[lang]/u/[username]">) {
  const locale = await publicLocale();
  const t = translations(locale);

  const profile = await profileFor(params);
  if (!profile) {
    notFound();
  }
  if (profile.hidden) {
    // Hidden by the team: only the person themselves and the team still see it.
    const viewer = await getCurrentUser();
    if (viewer?.id !== profile.userId && (viewer?.role ?? "user") === "user") {
      notFound();
    }
  }
  // One address per profile: /@Ana goes to /@ana.
  const [{ username }, search] = await Promise.all([params, searchParams]);
  const path = `/@${profile.username}`;
  if (username !== profile.username) {
    redirect(localizedHref(pageHref(path, search, pageNumber(search)), locale));
  }

  const [projects, supported, comments] = await Promise.all([
    listPublishedProjectsOf(profile.userId, pageNumber(search)),
    listSupportedProjects(profile.userId, pageNumber(search, "pagina-apoiados")),
    recentCommentsOf(profile.userId, pageNumber(search, "pagina-comentarios"), locale),
  ]);
  const place = profile.location ? placeOf(t, locale, profile.location) : null;
  const roles = profileOptions.filter((option) => profile.profiles.includes(option.value));
  const shownLinks = links.flatMap((link) => {
    const href = profile[link.field];
    return href ? [{ ...link, href }] : [];
  });

  return (
    <>
      {profile.hidden && (
        <p role="status" className="mb-4 rounded-lg border border-coral/60 bg-coral/10 px-4 py-3">
          <span className="font-semibold">{t("Perfil ocultado pela equipa da Plura.")}</span>
          {t(" O público não vê esta página.")}
          {profile.hidden.reason && (
            <>
              {t(" Motivo: ")}
              {profile.hidden.reason}
            </>
          )}
        </p>
      )}
      <article className="rounded-2xl border bg-card px-5 py-7 sm:px-8 sm:py-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="relative size-24 shrink-0">
            <Avatar
              name={profile.name}
              image={profile.image}
              size={96}
              className="size-24 text-4xl"
            />
            {profile.shownBadge && (
              <ProfileBadge
                badgeKey={profile.shownBadge}
                membershipNumber={profile.memberNumber ?? undefined}
                className="absolute -right-2 -bottom-2 size-11"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-balance break-words">
              {profile.name}
              {profile.verified && (
                <>
                  {" "}
                  <VerifiedBadge className="ml-1 size-[0.72em] align-middle" />
                </>
              )}
            </h1>
            <p className="mt-0.5 text-muted-foreground">@{profile.username}</p>
            {profile.headline && <p className="mt-3 text-lg text-pretty">{profile.headline}</p>}
            {roles.length > 0 && (
              <ul aria-label={t("Perfis")} className="mt-3 flex flex-wrap gap-2">
                {roles.map((role) => (
                  <li
                    key={role.value}
                    className="rounded-full bg-lime/40 px-3 py-1 text-sm font-medium"
                  >
                    {t(role.label)}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <CopyLinkButton />
            <Suspense fallback={null}>
              <ViewerActions userId={profile.userId} />
            </Suspense>
          </div>
        </div>

        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          {place && (
            <li className="flex items-center gap-1.5">
              <HugeiconsIcon icon={Location01Icon} className="size-4.5" />
              {place}
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <HugeiconsIcon icon={Calendar03Icon} className="size-4.5" />
            {t("Na Plura desde ")}
            {monthYear(locale).format(profile.memberSince)}
            {profile.memberNumber !== null && ` · Membro #${profile.memberNumber}`}
          </li>
        </ul>

        {profile.bio && (
          <section className="mt-7 border-t pt-6">
            <h2 className="font-heading text-lg font-semibold">{t("Sobre")}</h2>
            <p className="mt-2 max-w-prose leading-7 break-words whitespace-pre-line">
              {profile.bio}
            </p>
          </section>
        )}

        {profile.badges.length > 0 && (
          <section className="mt-7 border-t pt-6">
            <h2 className="font-heading text-lg font-semibold">{t("Distintivos")}</h2>
            <ul className="mt-3 flex flex-wrap gap-3">
              {profile.badges.map((badge) => (
                <li key={badge}>
                  <ProfileBadge
                    badgeKey={badge}
                    membershipNumber={profile.memberNumber ?? undefined}
                    className="size-14"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {shownLinks.length > 0 && (
          <section className="mt-7 border-t pt-6">
            <h2 className="font-heading text-lg font-semibold">{t("Ligações")}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {shownLinks.map((link) => (
                <li key={link.field}>
                  <Button asChild variant="outline">
                    {/* Written by the member: no credit to the linked site, no access to this window. */}
                    <a href={link.href} target="_blank" rel="noopener noreferrer nofollow ugc">
                      <HugeiconsIcon icon={link.icon} />
                      {t(link.label)}
                      <span className="sr-only">{t(" (abre noutro separador)")}</span>
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
      {projects.total > 0 && (
        <section id="publicados" className="mt-8">
          <h2 className="font-heading text-xl font-bold tracking-tight">{t("Projectos")}</h2>
          <div className="mt-4 flex flex-col gap-4">
            <ProjectList projects={projects.items} showAchievements />
          </div>
          <ListPagination
            path={path}
            params={search}
            pagination={projects}
            label={t("Páginas dos projectos publicados")}
            anchor="publicados"
          />
        </section>
      )}
      {supported.total > 0 && (
        <section id="apoiados" className="mt-8">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            {t("Projectos que apoia")}
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            <ProjectList projects={supported.items} />
          </div>
          <ListPagination
            path={path}
            params={search}
            pagination={supported}
            pageKey="pagina-apoiados"
            label={t("Páginas dos projectos apoiados")}
            anchor="apoiados"
          />
        </section>
      )}
      {comments.total > 0 && (
        <section id="comentarios" className="mt-8">
          <h2 className="font-heading text-xl font-bold tracking-tight">
            {t("Comentários recentes")}
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {comments.items.map((comment) => (
              <li key={comment.id} className="rounded-2xl border bg-card px-5 py-4">
                <p className="text-sm text-muted-foreground">
                  {t("Em")}{" "}
                  <Link
                    href={commentHref(comment.slug, comment.id)}
                    className="font-semibold text-foreground underline underline-offset-4"
                  >
                    {comment.project}
                  </Link>{" "}
                  · {comment.when}
                </p>
                <p className="mt-1.5 line-clamp-3 leading-7 break-words whitespace-pre-line">
                  {comment.body}
                </p>
              </li>
            ))}
          </ul>
          <ListPagination
            path={path}
            params={search}
            pagination={comments}
            pageKey="pagina-comentarios"
            label={t("Páginas dos comentários recentes")}
            anchor="comentarios"
          />
        </section>
      )}
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/[lang]/u/[username]">) {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense
          fallback={
            <div aria-hidden="true" className="h-80 animate-pulse rounded-2xl bg-muted/60" />
          }
        >
          <Profile params={params} searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={null}>
          <ProfileData params={params} />
        </Suspense>
      </main>
    </div>
  );
}
