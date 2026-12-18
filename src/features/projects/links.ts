/**
 * Telling when two links lead to the same thing, so that a project already
 * in the directory is noticed when it is submitted again. This only ever
 * produces a warning for a person to judge: it never refuses anything.
 */

/** The links of a project that say what it is. The video is not one of them. */
export const linkFields = [
  "mainUrl",
  "storeUrl",
  "sourceUrl",
  "demoUrl",
  "docsUrl",
  "otherUrl",
] as const;

export type LinkField = (typeof linkFields)[number];

export const VIDEO_HOSTS = ["youtube.com", "youtu.be", "vimeo.com"] as const;

/** What a link carries for whoever shared it, not for where it leads. */
const TRACKING = /^(utm_.+|ref|ref_src|referrer|source|fbclid|gclid|igshid|mc_cid|mc_eid|si)$/i;

/**
 * Sites that hold the pages of many different projects. Their front page
 * says nothing about which project a link is for.
 */
const SHARED_HOSTS = new Set([
  "apps.apple.com",
  "docs.google.com",
  "drive.google.com",
  "facebook.com",
  "figma.com",
  "github.com",
  "gitlab.com",
  "instagram.com",
  "linkedin.com",
  "linktr.ee",
  "notion.so",
  "play.google.com",
  "t.me",
  "tiktok.com",
  "twitter.com",
  "wa.me",
  "x.com",
  "youtu.be",
  "youtube.com",
]);

function parse(url: string): URL | null {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed : null;
  } catch {
    return null;
  }
}

/** Adds the source recognized by the project's own analytics. */
export function projectLink(url: string, tagged: boolean): string {
  if (!tagged) {
    return url;
  }
  const parsed = parse(url);
  if (!parsed) {
    return url;
  }
  parsed.searchParams.set("utm_source", "plura");
  return parsed.toString();
}

/** The site of a link without "www." or "m.", in lower case. Null when it is not a web link. */
export function linkHost(url: string): string | null {
  const parsed = parse(url);
  return parsed ? parsed.hostname.toLowerCase().replace(/^(www|m)\./, "") : null;
}

/**
 * A link reduced to what it leads to: two links with the same key are the
 * same destination. "http" or "https", "www.", capital letters, a slash at
 * the end, the part after "#" and what trackers add make no difference.
 * Null when the link says nothing about which project it is for.
 */
export function linkKey(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  const parsed = parse(url);
  const host = linkHost(url);
  if (!parsed || !host) {
    return null;
  }
  const path = parsed.pathname
    .toLowerCase()
    .replace(/\/index\.(html?|php)$/, "")
    .replace(/\/+$/, "");
  const query = [...parsed.searchParams.entries()]
    .filter(([name]) => !TRACKING.test(name))
    .map(([name, value]) => `${name.toLowerCase()}=${value}`)
    .sort()
    .join("&");
  if (SHARED_HOSTS.has(host) && path === "" && query === "") {
    return null;
  }
  return `${host}${path}${query ? `?${query}` : ""}`;
}

/** The keys of every link given, without repeats. */
export function linkKeysOf(urls: readonly (string | null | undefined)[]): string[] {
  return [...new Set(urls.map(linkKey).filter((key): key is string => key !== null))];
}

/** Whether two sets of links share a destination. */
export function sharesLink(
  one: readonly (string | null | undefined)[],
  other: readonly (string | null | undefined)[],
): boolean {
  const keys = new Set(linkKeysOf(one));
  return linkKeysOf(other).some((key) => keys.has(key));
}
