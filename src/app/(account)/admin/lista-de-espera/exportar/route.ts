import { confirmStaffSession } from "@/features/auth/staff-mfa";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/** A cell that a spreadsheet will not run: what starts like a formula is quoted as text. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** The whole waiting list as a CSV file. For administrators only: to anyone else it does not exist. */
export async function GET(): Promise<Response> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") {
    return new Response("Not found", { status: 404 });
  }
  const sessionError = await confirmStaffSession(user);
  if (sessionError) {
    return new Response(sessionError, {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const entries = await db().waitlistEntry.findMany({ orderBy: { createdAt: "asc" } });
  const rows = [
    "email,registado_em,avisado_em",
    ...entries.map((entry) =>
      [
        cell(entry.email),
        entry.createdAt.toISOString(),
        entry.notifiedAt?.toISOString() ?? "",
      ].join(","),
    ),
  ];
  return new Response(`${rows.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="plura-lista-de-espera.csv"',
      "Cache-Control": "no-store",
    },
  });
}
