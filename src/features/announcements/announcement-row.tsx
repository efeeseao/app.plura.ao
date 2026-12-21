import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import type { AnnouncementView, SupportContext } from "@/features/announcements/queries";
import { kindLabel } from "@/features/announcements/rules";
import { SupportButton } from "@/features/announcements/support-button";
import { formatLocale } from "@/features/i18n/locale";
import { getTranslations, publicLocale } from "@/features/i18n/server";
import { Badge, type BadgeTone } from "@/features/projects/badges";
import { RankBadge } from "@/features/ranking/rank-badge";
import { cn } from "@/lib/utils";

const kindTones: Record<string, BadgeTone> = {
  presentation: "sky",
  "first-version": "green",
  "major-update": "violet",
};

const shortDate = (locale: string) =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Luanda",
  });

export async function KindBadge({ kind }: { kind: string }) {
  const t = await getTranslations();
  return (
    <Badge tone={kindTones[kind] ?? "neutral"} size="sm">
      {t(kindLabel(kind))}
    </Badge>
  );
}

interface AnnouncementRowProps {
  announcement: AnnouncementView;
  context: SupportContext;
  /** The place in the week's ranking, when the list is one. */
  rank?: number;
  /** On the project's own page the project needs no introduction, and the text is read whole. */
  onProjectPage?: boolean;
}

/**
 * An announcement as one line of a list: what kind it is, its title, what it
 * says and whose it is, with its supports to the side.
 */
export async function AnnouncementRow({
  announcement,
  context,
  rank,
  onProjectPage = false,
}: AnnouncementRowProps) {
  const locale = await publicLocale();
  const { project } = announcement;
  const own =
    context.viewerId !== null &&
    (project.ownerId === context.viewerId ||
      project.credits.some((credit) => credit.userId === context.viewerId));
  const href = `/projectos/${project.slug ?? ""}#anuncio-${announcement.id}`;

  return (
    <article
      id={onProjectPage ? `anuncio-${announcement.id}` : undefined}
      className={cn(
        "relative flex items-start gap-4",
        onProjectPage
          ? "scroll-mt-24 py-4"
          : "-mx-3 rounded-2xl px-3 py-3.5 transition-colors focus-within:bg-muted/50 hover:bg-muted/50",
      )}
    >
      {!onProjectPage && (
        <div className="flex shrink-0 items-center gap-2">
          {rank !== undefined && <RankBadge rank={rank} locale={locale} />}
          <ProjectLogo
            name={project.name}
            logoUrl={project.logoUrl}
            className="size-9 rounded-xl text-lg sm:size-11"
          />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <KindBadge kind={announcement.kind} />
          {!onProjectPage && <span className="font-medium text-foreground">{project.name}</span>}
          {announcement.publishedAt && (
            <time dateTime={announcement.publishedAt.toISOString()}>
              {shortDate(formatLocale(locale)).format(announcement.publishedAt)}
            </time>
          )}
        </p>
        <h3 className="mt-1 font-heading text-base font-bold tracking-tight break-words">
          {onProjectPage ? (
            announcement.title
          ) : (
            <Link
              href={href}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
            >
              {announcement.title}
            </Link>
          )}
        </h3>
        <p
          className={cn(
            "mt-0.5 text-pretty break-words whitespace-pre-line text-muted-foreground",
            !onProjectPage && "line-clamp-2",
          )}
        >
          {announcement.body}
        </p>
      </div>
      <SupportButton
        key={`${announcement.id}:${announcement.supportCount}:${context.supported.has(announcement.id) ? 1 : 0}`}
        announcementId={announcement.id}
        title={announcement.title}
        count={announcement.supportCount}
        supported={context.supported.has(announcement.id)}
        own={own}
        open={announcement.weekKey === context.weekKey}
      />
    </article>
  );
}
