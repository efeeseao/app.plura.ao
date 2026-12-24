import "server-only";

import type { Prisma } from "@/generated/prisma/client";

export async function lockProject(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "project" WHERE id = ${id} FOR NO KEY UPDATE`;
}
