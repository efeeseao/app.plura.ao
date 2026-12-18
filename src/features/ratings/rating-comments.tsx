import { ListPagination } from "@/components/list-pagination";
import { getTranslations } from "@/features/i18n/server";
import { RatingStars } from "@/features/ratings/rating-summary";
import { ratingCommentsAnchor } from "@/features/ratings/rules";
import { readRatingComments } from "@/features/ratings/store";
import { pageNumber, type SearchParams } from "@/lib/pagination";

const pageKey = "pagina-avaliacoes";

export async function RatingComments({
  projectId,
  ownerId,
  path,
  params,
}: {
  projectId: string;
  ownerId: string;
  path: string;
  params: SearchParams;
}) {
  const t = await getTranslations();

  const comments = await readRatingComments(projectId, ownerId, pageNumber(params, pageKey));
  return (
    <section
      id={ratingCommentsAnchor}
      aria-labelledby="titulo-comentarios-avaliacoes"
      className="scroll-mt-24 rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-7"
    >
      <h2
        id="titulo-comentarios-avaliacoes"
        className="font-heading text-xl font-bold tracking-tight"
      >
        {t("Comentários das avaliações")}
      </h2>
      {comments.total === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Ainda não recebeu comentários nas avaliações.")}
        </p>
      ) : (
        <ul className="mt-2 divide-y">
          {comments.items.map(({ userId, stars, comment }) => (
            <li key={userId} className="space-y-1 py-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <RatingStars value={stars} />
                {stars}
                {t(" de 5")}
              </p>
              <p className="wrap-anywhere whitespace-pre-wrap">{comment}</p>
            </li>
          ))}
        </ul>
      )}
      <ListPagination
        path={path}
        params={params}
        pagination={comments}
        pageKey={pageKey}
        label={t("Páginas de comentários das avaliações")}
        anchor={ratingCommentsAnchor}
      />
    </section>
  );
}
