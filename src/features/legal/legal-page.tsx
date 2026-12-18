import type { ReactNode } from "react";

import { Link } from "@/components/link";
import { publicLocale, translations } from "@/features/i18n/server";
import { LEGAL_CONTACT, LEGAL_UPDATED, legalDate, sectionId } from "@/features/legal/legal";
import { ProjectShell } from "@/features/projects/page-shell";

export interface LegalSection {
  title: string;
  /** Paragraphs and lists, in order. */
  body: ReactNode;
}

interface LegalPageProps {
  title: string;
  lead: string;
  sections: LegalSection[];
  /** The other text, linked at the end. */
  other: { href: "/termos" | "/privacidade"; label: string };
}

const linkClass = "font-medium text-foreground underline underline-offset-4";

/** The address questions go to, as a link. */
export function LegalContact() {
  return (
    <a href={`mailto:${LEGAL_CONTACT}`} className={linkClass}>
      {LEGAL_CONTACT}
    </a>
  );
}

/** A terms or privacy text: the date, a list of the sections, and each section with its own address. */
export async function LegalPage({ title, lead, sections, other }: LegalPageProps) {
  const locale = await publicLocale();
  const t = translations(locale);

  return (
    <ProjectShell narrow>
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 max-w-2xl text-lg text-pretty text-muted-foreground">{lead}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          {t("Última actualização: ")}
          <time dateTime={LEGAL_UPDATED}>
            {locale === "en"
              ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(
                  new Date(LEGAL_UPDATED),
                )
              : legalDate(LEGAL_UPDATED)}
          </time>
        </p>
      </div>
      <nav aria-label={t("Secções")} className="rounded-2xl border bg-card px-5 py-4 sm:px-8">
        <ol className="grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
          {sections.map((section, index) => (
            <li key={t(section.title)}>
              <a
                href={`#${sectionId(section.title)}`}
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {index + 1}. {t(section.title)}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <article className="flex flex-col gap-8 rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7">
        {sections.map((section, index) => (
          <section
            key={t(section.title)}
            id={sectionId(section.title)}
            aria-labelledby={`${sectionId(section.title)}-titulo`}
            className="scroll-mt-24"
          >
            <h2
              id={`${sectionId(section.title)}-titulo`}
              className="font-heading text-xl font-bold tracking-tight"
            >
              {index + 1}. {t(section.title)}
            </h2>
            <div className="mt-3 flex max-w-2xl flex-col gap-3 text-pretty text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
              {section.body}
            </div>
          </section>
        ))}
      </article>
      <p className="text-sm text-muted-foreground">
        {t("Leia também")}{" "}
        <Link href={other.href} className={linkClass}>
          {other.label}
        </Link>
        {t(". Dúvidas: ")}
        <LegalContact />.
      </p>
    </ProjectShell>
  );
}
