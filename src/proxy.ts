import { type NextRequest, NextResponse } from "next/server";

import { maintenanceIsOn } from "@/features/admin/settings";
import { isBeforeLaunch } from "@/features/launch/rules";
import { launchDate } from "@/features/launch/settings";
import { auth } from "@/lib/auth";

/** What stays open during maintenance: signing in, the team's own pages, the notice itself and the health check. */
const OPEN = ["/manutencao", "/entrar", "/api/auth", "/admin", "/api/health"];

/**
 * What stays open before the site opens to everyone, besides the above: the
 * countdown, the ways for the team to get back into an account, the
 * scheduler, and what a link preview or a crawler asks for.
 */
const OPEN_BEFORE_LAUNCH = [
  "/em-breve",
  "/recuperar-palavra-passe",
  "/repor-palavra-passe",
  "/api/cron",
  "/og",
  "/robots.txt",
  "/manifest.webmanifest",
  "/apple-icon",
];

function within(pathname: string, paths: string[]): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

interface Gate {
  maintenance: boolean;
  launch: Date | null;
}

// Asked of the database at most once in this long, so that a visit costs nothing extra.
const FRESH_FOR = 5000;
let known: { gate: Gate; at: number } | undefined;

async function gate(): Promise<Gate> {
  const now = Date.now();
  if (known && now - known.at < FRESH_FOR) {
    return known.gate;
  }
  try {
    const [maintenance, launch] = await Promise.all([maintenanceIsOn(), launchDate()]);
    known = { gate: { maintenance, launch }, at: now };
  } catch (error) {
    // Without an answer the site stays as it was: open, unless it was already closed.
    console.error("Could not read whether the site is open", error);
    known = { gate: known?.gate ?? { maintenance: false, launch: null }, at: now };
  }
  return known.gate;
}

async function isStaff(request: NextRequest): Promise<boolean> {
  try {
    const session = await auth().api.getSession({ headers: request.headers });
    const role = session?.user.role;
    return !session?.user.bannedAt && (role === "admin" || role === "moderator");
  } catch {
    return false;
  }
}

/** The maintenance notice, with a 503 so that search engines come back later. */
async function maintenance(request: NextRequest): Promise<NextResponse> {
  const headers = { "Retry-After": "600", "Cache-Control": "no-store" };
  const plain = new NextResponse("A Plura está em manutenção. Tente daqui a pouco.", {
    status: 503,
    headers,
  });
  if (request.method !== "GET" && request.method !== "HEAD") {
    return plain;
  }
  // A rewrite cannot carry a status of its own, so the notice is fetched and
  // sent with the 503.
  try {
    const notice = await fetch(new URL("/manutencao", request.nextUrl.origin), {
      cache: "no-store",
    });
    if (notice.ok) {
      return new NextResponse(await notice.text(), {
        status: 503,
        headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
      });
    }
  } catch (error) {
    console.error("Could not load the maintenance notice", error);
  }
  return plain;
}

/**
 * Decides who gets in. During maintenance, and before the site opens to
 * everyone, only the team does: the rest get the notice or the countdown.
 * The opening needs nobody: once its moment passes, requests go through.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (within(pathname, OPEN)) {
    return NextResponse.next();
  }
  const state = await gate();
  const beforeLaunch =
    isBeforeLaunch(state.launch, new Date()) && !within(pathname, OPEN_BEFORE_LAUNCH);
  if ((!state.maintenance && !beforeLaunch) || (await isStaff(request))) {
    return NextResponse.next();
  }
  if (state.maintenance) {
    return maintenance(request);
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse("A Plura ainda não abriu.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  // Temporary, and never remembered: on the day, the same address shows the site.
  const response = NextResponse.redirect(new URL("/em-breve", request.nextUrl.origin), 307);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  // Everything but the files the notice and the countdown themselves need.
  matcher: [
    "/((?!_next/|brand/|vendor/|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|woff2?|css|js|map)$).*)",
  ],
};
