import { z } from "zod";

const postgresUrl = z
  .url({ error: "must be a connection string" })
  .refine((value) => /^postgres(ql)?:\/\//.test(value), {
    error: "must start with postgresql://",
  });

/** A variable left empty in `.env` (`KEY=`) counts as not set. */
const optional = z.string().min(1).optional();

const schema = z
  .object({
    /** Pooled Neon connection, used by the running app. */
    DATABASE_URL: postgresUrl,
    /** Direct Neon connection, used by Prisma migrations. */
    DIRECT_URL: postgresUrl.optional(),

    /** Signs and encrypts sessions. Generate with `openssl rand -base64 32`. */
    BETTER_AUTH_SECRET: z.string().min(32, { error: "must have at least 32 characters" }),
    /** The public address of the site, with no path: the links in emails start here. */
    BETTER_AUTH_URL: z.url({ error: "must be a URL, such as http://localhost:3100" }),

    /** Without it, emails are not sent: in development they are printed in the terminal. */
    RESEND_API_KEY: optional,
    /** The sender, such as `Plura <ola@example.com>`, on a domain verified in Resend. */
    EMAIL_FROM: optional,

    /** From the UploadThing dashboard. Without it, profile photos cannot be uploaded. */
    UPLOADTHING_TOKEN: optional,

    /** Enable project media uploads only after private ACL overrides are available. */
    PROJECT_UPLOADS_ENABLED: z.enum(["on", "off"]).optional(),

    /**
     * The request header in which the hosting proxy puts the visitor's
     * address, such as `x-forwarded-for` on Vercel. Set it only when a proxy
     * you trust overwrites it: without it, attempts are limited per email only
     * and project metrics count signed-in members only.
     */
    CLIENT_IP_HEADER: z
      .string()
      .regex(/^[a-z0-9-]+$/, { error: "must be a header name in lower case" })
      .optional(),

    /**
     * Lets a scheduler close the ranking week on time, by calling
     * `/api/cron/ranking` with `Authorization: Bearer <secret>`. Without it
     * the week still closes, on the first visit after it ends.
     */
    CRON_SECRET: z.string().min(24, { error: "must have at least 24 characters" }).optional(),

    /**
     * "on" closes the site for maintenance whatever the switch in the
     * administration says. For when the database itself is being worked on.
     */
    MAINTENANCE_MODE: z.enum(["on", "off"]).optional(),

    /** Enforce a verified second factor for sensitive administration actions. */
    STAFF_MFA_REQUIRED: z.enum(["on", "off"]).optional(),

    /**
     * When the site opens to everyone, such as 2027-01-15T09:00:00+01:00.
     * Until then only the team gets in and everyone else sees the countdown.
     * A date set in the administration wins over this one.
     */
    LAUNCH_AT: z.iso
      .datetime({ offset: true, error: "must be a date and time with its offset" })
      .optional(),

    /**
     * The codes Google Search Console and Bing Webmaster Tools give to prove
     * the site is yours. Each adds a tag to every page.
     */
    GOOGLE_SITE_VERIFICATION: optional,
    BING_SITE_VERIFICATION: optional,

    /** Each sign-in provider is offered only when both of its values are set. */
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    GITHUB_CLIENT_ID: optional,
    GITHUB_CLIENT_SECRET: optional,
  })
  .superRefine((value, context) => {
    const pairs = [
      ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
      ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"],
      ["RESEND_API_KEY", "EMAIL_FROM"],
    ] as const;
    for (const [first, second] of pairs) {
      if (Boolean(value[first]) !== Boolean(value[second])) {
        context.addIssue({
          code: "custom",
          path: [value[first] ? second : first],
          message: `must be set together with ${value[first] ? first : second}`,
        });
      }
    }
  });

export type Env = z.infer<typeof schema>;

/** Validates the server environment. Throws one error naming every bad variable. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // `KEY=` in a .env file arrives as an empty string: treat it as missing.
  const filled = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = schema.safeParse(filled);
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

export function projectUploadsEnabled(): boolean {
  const config = env();
  return config.PROJECT_UPLOADS_ENABLED === "on" && Boolean(config.UPLOADTHING_TOKEN);
}
