import { type NextRequest, NextResponse } from "next/server";

import { maintenanceIsOn } from "@/features/admin/settings";
import { auth } from "@/lib/auth";

/** What stays open during maintenance: signing in, the team's own pages and the notice itself. */
const OPEN = ["/manutencao", "/entrar", "/api/auth", "/admin"];

// Asked of the database at most once in this long, so that a visit costs nothing extra.
const FRESH_FOR = 5000;
let known: { on: boolean; at: number } | undefined;

async function closed(): Promise<boolean> {
  const now = Date.now();
  if (known && now - known.at < FRESH_FOR) {
    return known.on;
  }
  try {
    known = { on: await maintenanceIsOn(), at: now };
  } catch (error) {
    // Without an answer the site stays as it was: open, unless it was already closed.
    console.error("Could not read the maintenance switch", error);
    known = { on: known?.on ?? false, at: now };
  }
  return known.on;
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

/**
 * Closes the site for maintenance. While the switch is on, everyone but the
 * team gets the notice, with a 503 so that search engines come back later.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (OPEN.some((open) => pathname === open || pathname.startsWith(`${open}/`))) {
    return NextResponse.next();
  }
  if (!(await closed()) || (await isStaff(request))) {
    return NextResponse.next();
  }
  const headers = { "Retry-After": "600", "Cache-Control": "no-store" };
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse("A Plura está em manutenção. Tente daqui a pouco.", {
      status: 503,
      headers,
    });
  }
  // A rewrite cannot carry a status of its own, so the notice is fetched and
  // sent with the 503 that tells search engines to come back later.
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
  return new NextResponse("A Plura está em manutenção. Tente daqui a pouco.", {
    status: 503,
    headers,
  });
}

export const config = {
  // Everything but the files the notice itself needs.
  matcher: [
    "/((?!_next/|brand/|vendor/|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|woff2?|css|js|map)$).*)",
  ],
};
