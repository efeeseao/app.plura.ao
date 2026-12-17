import { getPublishedSummary } from "@/features/projects/queries";
import { looksLikeSlug } from "@/features/projects/slug";
import { categoryName } from "@/lib/categories";
import { ogCard } from "@/lib/og";

/** The card for a link to a published project that has no cover of its own. */
export async function GET(_request: Request, { params }: RouteContext<"/og/projecto/[slug]">) {
  const { slug } = await params;
  const project = looksLikeSlug(slug) ? await getPublishedSummary(slug) : null;
  if (!project) {
    return new Response(null, { status: 404 });
  }
  const category = project.mainCategory ? categoryName(project.mainCategory) : undefined;
  return ogCard(
    { eyebrow: category ?? "Projecto", title: project.name, text: project.tagline },
    3600,
  );
}
