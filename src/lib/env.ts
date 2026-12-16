import { z } from "zod";

const postgresUrl = z
  .url({ error: "must be a connection string" })
  .refine((value) => /^postgres(ql)?:\/\//.test(value), {
    error: "must start with postgresql://",
  });

const schema = z.object({
  /** Pooled Neon connection, used by the running app. */
  DATABASE_URL: postgresUrl,
  /** Direct Neon connection, used by Prisma migrations. */
  DIRECT_URL: postgresUrl.optional(),
});

export type Env = z.infer<typeof schema>;

/** Validates the server environment. Throws one error naming every bad variable. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment variables (see .env.example). ${problems}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** The validated environment, checked on first use so a build needs no secrets. */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
