/**
 * The hosts whose pictures Plura resizes before sending them: the upload
 * storage and the photos of the sign-in providers. A picture from anywhere
 * else is shown as it is, because resizing means this server fetching it,
 * and it only fetches from places it knows. next.config.ts reads this list.
 */
export const imageHosts = [
  "**.ufs.sh",
  "utfs.io",
  "lh3.googleusercontent.com",
  "avatars.githubusercontent.com",
] as const;

/** Whether a picture's address is on one of those hosts, over https. */
export function canResize(address: string): boolean {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") {
    return false;
  }
  return imageHosts.some((host) =>
    host.startsWith("**.") ? url.hostname.endsWith(host.slice(2)) : url.hostname === host,
  );
}
