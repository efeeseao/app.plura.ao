/**
 * A link someone typed, as a safe address, or null. Only https, with a real
 * host and no credentials in it: member links are shown to everyone, so they
 * must not be able to carry a script or pass for another site. "exemplo.com"
 * is taken as "https://exemplo.com".
 */
export function parseHttpsUrl(value: string, hosts?: readonly string[]): string | null {
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.length > 300) {
    return null;
  }
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  const hostOk = hosts
    ? hosts.some((host) => url.hostname === host || url.hostname === `www.${host}`)
    : url.hostname.includes(".");
  if (url.protocol !== "https:" || url.username || url.password || !hostOk) {
    return null;
  }
  return url.toString();
}
