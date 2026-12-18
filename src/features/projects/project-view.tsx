import {
  ArrowUpRight01Icon,
  Calendar03Icon,
  Comment01Icon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { type ReactNode } from "react";

import { Avatar } from "@/components/avatar";
import { NameBadge } from "@/components/badge/name-badge";
import { Link } from "@/components/link";
import { ProjectLogo } from "@/components/project-logo";
import { RemoteImage } from "@/components/remote-image";
import { Button } from "@/components/ui/button";
import { formatMonth } from "@/features/announcements/rules";
import { linkOfField, type MetricLink } from "@/features/metrics/rules";
import { AvailabilityBadge, Badge, StageBadge } from "@/features/projects/badges";
import { projectLink } from "@/features/projects/links";
import {
  angolaTieOptions,
  availabilityOptions,
  customerTypeOptions,
  labelOf,
  linkFields,
  monetizationOptions,
  requestOptions,
  sourceCodeOptions,
  stageOptions,
} from "@/features/projects/options";
import type { OwnProject } from "@/features/projects/queries";
import { shownBadgeOf } from "@/lib/badges";
import { categoryName } from "@/lib/categories";
import { provinces } from "@/lib/provinces";

const fullDate = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Luanda",
});

/** Where the project says it is based, written out. */
function baseOf(project: OwnProject): string | null {
  if (!project.baseCountry) {
    return null;
  }
  const country =
    project.baseCountry === "ao"
      ? "Angola"
      : new Intl.DisplayNames("pt-PT", { type: "region" }).of(project.baseCountry.toUpperCase());
  const province = provinces.find((item) => item.key === project.baseProvince)?.name;
  return [project.baseLocality, province, country].filter(Boolean).join(", ");
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t pt-6">
      <h2 className="font-heading text-lg font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Chips({ label, items }: { label: string; items: string[] }) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item}>
          <Badge plain>{item}</Badge>
        </li>
      ))}
    </ul>
  );
}

function Person({
  user,
  detail,
}: {
  user: {
    name: string;
    image: string | null;
    profile: { username: string; shownBadge: string | null } | null;
    badges: { badgeKey: string }[];
  };
  detail: string;
}) {
  const body = (
    <>
      <Avatar name={user.name} image={user.image} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="truncate">{user.name}</span>
          <NameBadge badgeKey={shownBadgeOf(user)} />
        </span>
        <span className="block truncate text-sm text-muted-foreground">{detail}</span>
      </span>
    </>
  );
  return user.profile ? (
    <Link
      href={`/@${user.profile.username}`}
      className="flex items-center gap-3 rounded-lg outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {body}
    </Link>
  ) : (
    <span className="flex items-center gap-3">{body}</span>
  );
}

const labels = (options: readonly { value: string; label: string }[], stored: string[]) =>
  options.filter((option) => stored.includes(option.value)).map((option) => option.label);

/**
 * The page of a project, exactly as the public sees it. The preview uses this
 * same component, so what the owner checks is what gets published.
 */
export function ProjectView({
  project,
  feedbackHref,
}: {
  project: OwnProject;
  feedbackHref?: string;
}) {
  const name = project.name || "Projecto sem nome";
  const categories = [project.mainCategory, ...project.secondaryCategories]
    .map((key) => (key ? categoryName(key) : undefined))
    .filter((item): item is string => Boolean(item));
  const stage = labelOf(stageOptions, project.stage);
  const availability = labelOf(availabilityOptions, project.availability);
  const [cover, ...gallery] = project.images;
  const base = baseOf(project);
  const availableSince = formatMonth(project.availableSince);
  const extraLinks = [
    ...linkFields.map((link) => ({
      label: link.label,
      href: project[link.field],
      metric: linkOfField[link.field],
    })),
    { label: "Vídeo", href: project.videoUrl, metric: linkOfField.videoUrl as MetricLink },
  ].flatMap((link) => (link.href ? [{ ...link, href: link.href }] : []));
  const details = [
    ["Código-fonte", labelOf(sourceCodeOptions, project.sourceCode)],
    ["Modelo", labelOf(monetizationOptions, project.monetization)],
    ["Para quem", labels(customerTypeOptions, project.customerTypes).join(", ")],
    ["Ligação a Angola", labels(angolaTieOptions, project.angolaTies).join(", ")],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const requests = labels(requestOptions, project.requests);
  const creators = project.credits.filter((credit) => credit.status === "accepted");

  return (
    <article className="flex flex-col gap-7 rounded-2xl border bg-card px-5 py-7 sm:px-8 sm:py-9">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <ProjectLogo name={name} logoUrl={project.logoUrl} className="size-20 text-4xl" />
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-balance break-words">
            {name}
          </h1>
          {project.tagline && (
            <p className="mt-1.5 text-lg text-pretty break-words text-muted-foreground">
              {project.tagline}
            </p>
          )}
          <ul className="mt-4 flex flex-wrap gap-2">
            {stage && (
              <li>
                <StageBadge stage={project.stage} />
              </li>
            )}
            {availability && (
              <li>
                <AvailabilityBadge availability={project.availability} />
              </li>
            )}
            {categories.map((category) => (
              <li key={category}>
                <Badge plain>{category}</Badge>
              </li>
            ))}
          </ul>
        </div>
        {project.mainUrl ? (
          <Button asChild size="lg" className="h-11 shrink-0">
            {/* Written by the member: no credit to the linked site, no access to this window. */}
            <a
              href={projectLink(project.mainUrl, project.tagLinks)}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              data-metric-link={linkOfField.mainUrl}
            >
              Visitar
              <HugeiconsIcon icon={ArrowUpRight01Icon} />
              <span className="sr-only"> (abre noutro separador)</span>
            </a>
          </Button>
        ) : (
          project.stage === "idea" &&
          feedbackHref && (
            <Button asChild size="lg" className="h-11 shrink-0">
              <a href={feedbackHref}>
                <HugeiconsIcon icon={Comment01Icon} aria-hidden="true" />
                Dar feedback
              </a>
            </Button>
          )
        )}
      </header>

      {cover && (
        <div className="flex flex-col gap-3">
          {/* The main picture of the page: fetched first, at the width of the column. */}
          <RemoteImage
            src={cover.url}
            alt={`Imagem de ${name}`}
            width={1280}
            height={720}
            sizes="(min-width: 1024px) 720px, 100vw"
            priority
            className="aspect-video w-full rounded-xl border bg-muted object-cover"
          />
          {gallery.length > 0 && (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {gallery.map((image, index) => (
                <li key={image.id}>
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <RemoteImage
                      src={image.url}
                      alt={`Imagem ${index + 2} de ${name} (abre noutro separador)`}
                      width={320}
                      height={180}
                      sizes="(min-width: 640px) 140px, 33vw"
                      className="aspect-video w-full rounded-lg border bg-muted object-cover"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {project.description && (
        <Section title="Sobre o projecto">
          <p className="max-w-prose leading-7 break-words whitespace-pre-line">
            {project.description}
          </p>
        </Section>
      )}

      {requests.length > 0 && (
        <Section title="O projecto procura">
          <Chips label="Pedidos do projecto" items={requests} />
        </Section>
      )}

      {extraLinks.length > 0 && (
        <Section title="Ligações">
          <ul className="flex flex-wrap gap-2">
            {extraLinks.map((link) => (
              <li key={link.label}>
                <Button asChild variant="outline">
                  <a
                    href={projectLink(link.href, project.tagLinks)}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    data-metric-link={link.metric}
                  >
                    {link.label}
                    <HugeiconsIcon icon={ArrowUpRight01Icon} />
                    <span className="sr-only"> (abre noutro separador)</span>
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(details.length > 0 || base) && (
        <Section title="Detalhes">
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {base && (
              <div>
                <dt className="text-sm text-muted-foreground">Base</dt>
                <dd className="flex items-start gap-1.5 font-medium">
                  {/* Level with the first line, however many lines the address takes. */}
                  <HugeiconsIcon
                    icon={Location01Icon}
                    className="mt-[0.1875rem] size-4.5 shrink-0"
                  />
                  {base}
                </dd>
              </div>
            )}
            {details.map(([term, value]) => (
              <div key={term}>
                <dt className="text-sm text-muted-foreground">{term}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">
            Informação declarada por quem publicou o projecto. A Plura não a verificou.
          </p>
        </Section>
      )}

      <Section title={creators.length > 0 ? "Criadores" : "Página"}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {creators.map((credit) => (
            <li key={credit.id}>
              <Person user={credit.user} detail={credit.role} />
            </li>
          ))}
          <li>
            <Person user={project.owner} detail="Responsável pela página" />
          </li>
        </ul>
        {project.publishedAt && (
          <p className="mt-5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <HugeiconsIcon icon={Calendar03Icon} className="size-4.5" />
            Publicado na Plura em {fullDate.format(project.publishedAt)}
          </p>
        )}
        {availableSince && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <HugeiconsIcon icon={Calendar03Icon} className="size-4.5" />
            Disponível desde {availableSince}
          </p>
        )}
      </Section>
    </article>
  );
}
