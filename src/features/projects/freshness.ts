export const PROJECT_REVIEW_DAYS = 90;

export function projectReviewCutoff(now: Date): Date {
  return new Date(now.getTime() - PROJECT_REVIEW_DAYS * 86_400_000);
}

export function projectNeedsReview(
  project: { status: string; publishedAt: Date | null; detailsCheckedAt: Date | null },
  now: Date,
): boolean {
  const checked = project.detailsCheckedAt ?? project.publishedAt;
  return project.status === "published" && checked !== null && checked <= projectReviewCutoff(now);
}

export function checkedProjectDetails(now = new Date()) {
  return { detailsCheckedAt: now, detailsReminderAt: null };
}
