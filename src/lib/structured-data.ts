import { categoryName } from "@/lib/categories";
import { absolute, site, siteUrl, summarize } from "@/lib/seo";

const CONTEXT = "https://schema.org";

function organizationNode() {
  return {
    "@type": "Organization",
    "@id": `${siteUrl()}/#organization`,
    name: site.name,
    url: siteUrl(),
    logo: absolute("/brand/plura-symbol.svg"),
    slogan: site.tagline,
    description: site.description,
    areaServed: { "@type": "Country", name: "Angola" },
  };
}

function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": `${siteUrl()}/#website`,
    name: site.name,
    url: siteUrl(),
    description: site.description,
    inLanguage: "pt-AO",
    publisher: { "@id": `${siteUrl()}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl()}/projectos?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/** Who Plura is and how to search it. For the home page. */
export function siteGraph() {
  return { "@context": CONTEXT, "@graph": [organizationNode(), websiteNode()] };
}

interface Crumb {
  name: string;
  path: string;
}

function breadcrumbNode(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Início", path: "/" }, ...crumbs].map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absolute(crumb.path),
    })),
  };
}

/** The way from the home page to this one. */
export function breadcrumbs(crumbs: Crumb[]) {
  return { "@context": CONTEXT, ...breadcrumbNode(crumbs) };
}

export interface ProjectFacts {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  logoUrl: string | null;
  cover: string | null;
  mainCategory: string | null;
  mainUrl: string | null;
  upvotes: number;
  commentCount: number;
  publishedAt: Date | null;
  updatedAt: Date;
  /** Left out when the owner has no public profile to point at. */
  owner: { name: string; username: string } | null;
}

/** A published project: the page, the product it presents and who made it. */
export function projectGraph(project: ProjectFacts) {
  const url = absolute(`/projectos/${project.slug}`);
  const category = project.mainCategory ? categoryName(project.mainCategory) : undefined;
  const image = project.cover ?? project.logoUrl;
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: project.name,
        description: project.tagline,
        inLanguage: "pt-AO",
        isPartOf: { "@id": `${siteUrl()}/#website` },
        ...(project.publishedAt && { datePublished: project.publishedAt.toISOString() }),
        dateModified: project.updatedAt.toISOString(),
        mainEntity: { "@id": `${url}#product` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#product`,
        name: project.name,
        description: summarize(project.description || project.tagline, 500),
        url: project.mainUrl ?? url,
        ...(image && { image }),
        ...(category && { applicationCategory: category }),
        ...(project.owner && {
          author: {
            "@type": "Person",
            name: project.owner.name,
            url: absolute(`/@${project.owner.username}`),
          },
        }),
        interactionStatistic: [
          {
            "@type": "InteractionCounter",
            interactionType: { "@type": "LikeAction" },
            userInteractionCount: project.upvotes,
          },
          {
            "@type": "InteractionCounter",
            interactionType: { "@type": "CommentAction" },
            userInteractionCount: project.commentCount,
          },
        ],
      },
      breadcrumbNode([
        { name: "Projectos", path: "/projectos" },
        ...(category && project.mainCategory
          ? [{ name: category, path: `/projectos/categorias/${project.mainCategory}` }]
          : []),
        { name: project.name, path: `/projectos/${project.slug}` },
      ]),
    ],
  };
}

export interface PersonFacts {
  username: string;
  name: string;
  image: string | null;
  headline: string | null;
  bio: string | null;
  links: (string | null)[];
  memberSince: Date;
}

/** A public profile: the page and the person it is about. */
export function profileGraph(person: PersonFacts) {
  const url = absolute(`/@${person.username}`);
  const about = person.headline ?? person.bio;
  const sameAs = person.links.filter((link): link is string => Boolean(link));
  return {
    "@context": CONTEXT,
    "@type": "ProfilePage",
    "@id": url,
    url,
    inLanguage: "pt-AO",
    dateCreated: person.memberSince.toISOString(),
    isPartOf: { "@id": `${siteUrl()}/#website` },
    mainEntity: {
      "@type": "Person",
      "@id": `${url}#person`,
      name: person.name,
      alternateName: `@${person.username}`,
      url,
      ...(about && { description: summarize(about, 300) }),
      ...(person.image && { image: person.image }),
      ...(sameAs.length > 0 && { sameAs }),
    },
  };
}

/** Questions and answers that are written on the page, word for word. */
export function faqGraph(items: { question: string; answer: string }[]) {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
