export type SearchParams = Record<string, string | string[] | undefined>;

export const LIST_PAGE_SIZE = 12;

export function pageNumber(params: SearchParams, key = "pagina"): number {
  const raw = params[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  const page = value && /^[1-9][0-9]*$/.test(value) ? Number(value) : 1;
  return Number.isSafeInteger(page) ? page : 1;
}

function pageBounds(total: number, requested: number, size: number) {
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, requested), pages);
  return { page, pages, total, skip: (page - 1) * size };
}

export function slicePage<T>(rows: readonly T[], requested: number, size = LIST_PAGE_SIZE) {
  const page = pageBounds(rows.length, requested, size);
  return { ...page, items: rows.slice(page.skip, page.skip + size) };
}

export async function paginate<T>(
  requested: number,
  count: () => Promise<number>,
  read: (window: { skip: number; take: number }) => Promise<T[]>,
  size = LIST_PAGE_SIZE,
) {
  const page = pageBounds(await count(), requested, size);
  const items = page.total === 0 ? [] : await read({ skip: page.skip, take: size });
  return { ...page, items };
}

export function pageHref(
  path: string,
  params: SearchParams,
  page: number,
  key = "pagina",
  anchor?: string,
): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (name === key || value === undefined) {
      continue;
    }
    for (const item of Array.isArray(value) ? value : [value]) {
      query.append(name, item);
    }
  }
  if (page > 1) {
    query.set(key, String(page));
  }
  const serialized = query.toString();
  return `${path}${serialized ? `?${serialized}` : ""}${anchor ? `#${anchor}` : ""}`;
}
