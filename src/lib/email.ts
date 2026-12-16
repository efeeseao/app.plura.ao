import "server-only";

import { Resend } from "resend";

import { env } from "@/lib/env";

export interface Email {
  to: string;
  subject: string;
  /** Plain text. Emails are text only for now: no template can break in a mail client. */
  text: string;
}

/**
 * Sends one email through Resend. Without `RESEND_API_KEY`, development
 * prints the email in the terminal so the links in it can still be followed;
 * production refuses, so a missing key is never a silent failure.
 */
export async function sendEmail({ to, subject, text }: Email): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();

  if (!RESEND_API_KEY || !EMAIL_FROM) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured: set RESEND_API_KEY and EMAIL_FROM.");
    }
    console.warn(
      `\n[email not sent: RESEND_API_KEY is not set]\nTo: ${to}\n${subject}\n\n${text}\n`,
    );
    return;
  }

  const { error } = await new Resend(RESEND_API_KEY).emails.send({
    from: EMAIL_FROM,
    to,
    subject,
    text,
  });
  if (error) {
    throw new Error(`Resend refused the email: ${error.message}`);
  }
}
