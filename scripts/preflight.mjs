// Checks that the environment has what production needs, before a deploy
// goes out without it. Prints the names of what is missing or wrong, never a
// value. Run it with `pnpm preflight`; the Vercel build runs it by itself.

const env = process.env;
const problems = [];
const warnings = [];

function need(name, why) {
  if (!env[name]) {
    problems.push(`${name} is not set: ${why}`);
    return false;
  }
  return true;
}

function advise(name, why) {
  if (!env[name]) {
    warnings.push(`${name} is not set: ${why}`);
  }
}

need("DATABASE_URL", "the application cannot reach its database");
need("DIRECT_URL", "migrations need the direct connection, not the pooled one");
if (need("BETTER_AUTH_SECRET", "sessions cannot be signed") && env.BETTER_AUTH_SECRET.length < 32) {
  problems.push("BETTER_AUTH_SECRET is shorter than 32 characters");
}
if (need("BETTER_AUTH_URL", "links in emails and canonical addresses start here")) {
  let url;
  try {
    url = new URL(env.BETTER_AUTH_URL);
  } catch {
    problems.push("BETTER_AUTH_URL is not an address");
  }
  if (url && url.protocol !== "https:") {
    problems.push("BETTER_AUTH_URL must start with https:// in production");
  }
  if (url && /^(localhost|127\.|0\.0\.0\.0)/.test(url.hostname)) {
    problems.push("BETTER_AUTH_URL points at this machine, not at the public site");
  }
  if (url && url.pathname !== "/" && url.pathname !== "") {
    problems.push("BETTER_AUTH_URL must have no path");
  }
}
need("RESEND_API_KEY", "no email can be sent: confirmation, password reset, notices");
need("EMAIL_FROM", "emails have no sender");
need("UPLOADTHING_TOKEN", "logos, pictures and photos cannot be uploaded");
if (
  need("CRON_SECRET", "the scheduler cannot close the ranking week") &&
  env.CRON_SECRET.length < 24
) {
  problems.push("CRON_SECRET is shorter than 24 characters");
}
need("CLIENT_IP_HEADER", "rate limits and visit counts have no visitor address to go by");

for (const provider of ["GOOGLE", "GITHUB"]) {
  const id = Boolean(env[`${provider}_CLIENT_ID`]);
  const secret = Boolean(env[`${provider}_CLIENT_SECRET`]);
  if (id !== secret) {
    problems.push(`${provider}_CLIENT_ID and ${provider}_CLIENT_SECRET must be set together`);
  }
}
if (env.LAUNCH_AT && Number.isNaN(new Date(env.LAUNCH_AT).getTime())) {
  problems.push("LAUNCH_AT is not a date and time");
}
if (env.MAINTENANCE_MODE === "on") {
  warnings.push("MAINTENANCE_MODE is on: the site will be closed to everyone but the team");
}
advise("GOOGLE_SITE_VERIFICATION", "Google Search Console cannot confirm the site is yours");
advise(
  "LAUNCH_AT",
  "the site opens to everyone as soon as it is deployed, unless a date is set in the administration",
);

for (const warning of warnings) {
  console.warn(`warning  ${warning}`);
}
for (const problem of problems) {
  console.error(`missing  ${problem}`);
}
if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s). See DEPLOY.md.`);
  process.exit(1);
}
process.stdout.write("The environment has what production needs.\n");
