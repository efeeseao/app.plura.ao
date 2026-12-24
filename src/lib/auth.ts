import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";

import {
  existingAccountEmail,
  passwordResetEmail,
  verificationEmail,
} from "@/features/auth/emails";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/schemas";
import { maySignUp } from "@/features/launch/settings";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { consume } from "@/lib/rate-limit";

/** The sign-in providers with credentials in the environment. */
export function enabledProviders() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = env();
  return {
    google:
      GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
        : undefined,
    github:
      GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET
        ? { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET }
        : undefined,
  };
}

function createAuth(client: ReturnType<typeof db>) {
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL, CLIENT_IP_HEADER } = env();
  const { google, github } = enabledProviders();

  return betterAuth({
    secret: BETTER_AUTH_SECRET,
    baseURL: BETTER_AUTH_URL,
    database: prismaAdapter(client, { provider: "postgresql" }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      // Nobody signs in with an address they have not shown to be theirs.
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, url }) {
        await sendEmail(passwordResetEmail(user, url));
      },
      // Signing up with a known email answers exactly like a new one, so the
      // form never reveals who has an account. The owner gets this instead.
      async onExistingUserSignUp({ user }) {
        await sendEmail(existingAccountEmail(user, `${BETTER_AUTH_URL}/entrar`));
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      // Signing in before verifying sends the link again.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      async sendVerificationEmail({ user, url }) {
        await sendEmail(verificationEmail(user, url));
      },
    },

    user: {
      // Reached only through the Server Action, which asks for the username first.
      deleteUser: { enabled: true },
      additionalFields: {
        // Written by the onboarding flow, never by a sign-up form.
        onboardedAt: { type: "date", required: false, input: false },
        // Changed only by an administrator, through the administration area.
        role: { type: "string", required: false, input: false, defaultValue: "user" },
        bannedAt: { type: "date", required: false, input: false },
      },
    },

    databaseHooks: {
      user: {
        create: {
          // Before the site opens, an account exists only for an invited
          // address, whichever way it is created: the form checks first and
          // says why, and this catches Google and GitHub.
          async before(user) {
            if (!(await maySignUp(user.email))) {
              throw new APIError("FORBIDDEN", {
                message: "Sign-up is by invitation until launch.",
              });
            }
            return { data: user };
          },
        },
      },
    },

    socialProviders: {
      ...(google && { google: { ...google, requireEmailVerification: true } }),
      ...(github && { github: { ...github, requireEmailVerification: true } }),
    },

    account: {
      accountLinking: { enabled: true, disableImplicitLinking: true },
    },

    // The forms go through Server Actions, which validate and count attempts
    // (src/features/auth/actions.ts). The same operations over plain HTTP
    // would walk around both, so they are switched off. What stays reachable
    // is what a link or a provider needs: callbacks, email verification, the
    // password-reset link, and reading or ending the session.
    disabledPaths: [
      "/sign-up/email",
      "/sign-in/email",
      "/sign-in/social",
      "/request-password-reset",
      "/reset-password",
      "/send-verification-email",
      "/change-password",
      "/set-password",
      "/change-email",
      "/update-user",
      "/delete-user",
      "/link-social",
      "/unlink-account",
      "/two-factor/enable",
      "/two-factor/disable",
      "/two-factor/get-totp-uri",
      "/two-factor/verify-totp",
      "/two-factor/verify-backup-code",
      "/two-factor/generate-backup-codes",
      "/revoke-session",
      "/revoke-sessions",
      "/revoke-other-sessions",
      // It answers with session tokens, which a script in the page must never read.
      "/list-sessions",
    ],

    // For the endpoints that stay open. Counted in the database, so the limit
    // holds across server instances. Better Auth applies it in production.
    rateLimit: { customStorage: { consume } },

    advanced: {
      ipAddress: { ipAddressHeaders: CLIENT_IP_HEADER ? [CLIENT_IP_HEADER] : [] },
    },

    telemetry: { enabled: false },

    // Must stay last: it writes the session cookie when a Server Action signs in.
    plugins: [twoFactor({ issuer: "Plura", allowPasswordless: true }), nextCookies()],
  });
}

// Kept in this module, not on globalThis: a change to the options above must
// take effect on the next hot reload. It is also rebuilt when the database
// client is replaced (see db()), so it never holds on to a stale one.
let cached: { instance: ReturnType<typeof createAuth>; client: ReturnType<typeof db> } | undefined;

/** Created on first use, so importing this file never needs secrets or a database. */
export function auth() {
  const client = db();
  if (cached?.client !== client) {
    cached = { instance: createAuth(client), client };
  }
  return cached.instance;
}
