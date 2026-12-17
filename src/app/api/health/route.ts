import { db } from "@/lib/db";

/**
 * For an uptime monitor: says whether the application answers and reaches
 * its database. Tells nothing else, and is never cached.
 */
export async function GET(): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  try {
    await db().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers });
  } catch (error) {
    console.error("Health check could not reach the database", error);
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }
}
