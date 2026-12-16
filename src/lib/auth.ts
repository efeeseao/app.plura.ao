import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import {
  existingAccountEmail,
  passwordResetEmail,
  verificationEmail,
} from "@/features/auth/emails";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/schemas";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";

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
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL } = env();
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
      additionalFields: {
        // Written by the onboarding flow, never by a sign-up form.
        onboardedAt: { type: "date", required: false, input: false },
      },
    },

    socialProviders: {
      ...(google && { google }),
      ...(github && { github }),
    },

    account: {
      // Google and GitHub verify emails themselves, so signing in with one of
      // them joins the account that already has that email.
      accountLinking: { enabled: true, trustedProviders: ["google", "github"] },
    },

    // Must stay last: it writes the session cookie when a Server Action signs in.
    plugins: [nextCookies()],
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
