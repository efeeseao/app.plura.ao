import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

// One client for the whole server. In development, hot reload re-evaluates
// this module, so the client is kept on globalThis to avoid opening a new
// connection pool on every save.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: env().DATABASE_URL }) });
}

/** Created on first use, so importing this file never needs a database. */
export function db() {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}
