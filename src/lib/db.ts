import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

/**
 * Which schema the generated client was built from: every model with its
 * columns. It is the same for every copy of this module the dev server holds,
 * and changes only when `prisma generate` runs after a schema change.
 */
function schemaFingerprint(): string {
  return Object.entries(Prisma)
    .filter(([name]) => name.endsWith("ScalarFieldEnum"))
    .map(([name, fields]) => `${name}:${Object.keys(fields as object).join(",")}`)
    .join(";");
}

// One client for the whole server. In development, hot reload re-evaluates
// this module, so the client is kept on globalThis to avoid opening a new
// connection pool on every save.
const globalForPrisma = globalThis as unknown as {
  prismaCache?: { client: PrismaClient; fingerprint: string };
};

/** How long a replaced client is kept, so requests already using it can finish. */
const RETIRE_AFTER_MS = 60_000;

/** Created on first use, so importing this file never needs a database. */
export function db(): PrismaClient {
  const cached = globalForPrisma.prismaCache;
  const fingerprint = schemaFingerprint();
  if (cached?.fingerprint === fingerprint) {
    return cached.client;
  }
  // After a migration the cached client knows nothing of the new models:
  // replace it instead of asking for a restart of the dev server. Comparing
  // schemas, not classes, matters: the dev server can hold several copies of
  // this module at once, and copies that disagreed on "is this my client?"
  // would keep closing each other's connections.
  if (cached) {
    const retired = cached.client;
    setTimeout(() => {
      void retired.$disconnect();
    }, RETIRE_AFTER_MS).unref();
  }
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env().DATABASE_URL }),
  });
  globalForPrisma.prismaCache = { client, fingerprint };
  return client;
}

/**
 * For transactions that make several round trips. The defaults (2 s to start,
 * 5 s to finish) are too tight when the database is far away or busy, and a
 * transaction that runs out of time fails the person's action.
 */
export const patientTransaction = { maxWait: 10_000, timeout: 20_000 } as const;
