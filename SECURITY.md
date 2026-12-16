# Security

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it in
private through GitHub: on the repository page, **Security → Report a
vulnerability**. Say what you found, how to reproduce it and what it lets
someone do. You will get an answer, and credit if you want it.

## What is in place

**Accounts**

- Passwords are hashed by Better Auth (scrypt) and need at least 10 characters.
- An email must be verified before its password can sign in.
- Signing up with a known email, and asking to reset an unknown one, answer
  exactly like the normal case: the forms do not reveal who has an account.
- A wrong email and a wrong password get the same message.
- Resetting a password ends every session of that account. Reset and
  verification links expire in one hour.
- Signing in with Google or GitHub joins an existing account only when that
  account's email was already verified. An unverified sign-up cannot be used
  to take over the account of the person who really owns the email.

- Changing the password asks for the current one, ends the sessions on other
  devices and tells the owner by email.
- The settings list the open sessions and can end them. Session tokens are
  never read for this: the page and its forms only see session ids.
- Deleting the account asks for the username and, when there is one, the
  password. Accounts without a password must have signed in within a day.

**Profiles**

- A public profile shows only what its owner chose: never the email, the
  objectives or how they found Plura. The location can be hidden.
- Profile links must be https, carry no credentials, and point to the right
  site (github.com, linkedin.com). They open with `noopener` and `nofollow`.
- Usernames are lower case, cannot take the name of a page or of the team,
  and can change once every 30 days.
- Profile photos are JPG, PNG or WebP up to 2 MB, never SVG. Only a signed-in
  member can upload, the count is limited, and a replaced photo is deleted.

**Projects**

- A project is private until the team approves it. Before that, its address
  answers only to its owner, and a search engine or a link preview gets no
  title and no description.
- Every action on a project checks that it belongs to the person asking.
- Project links follow the same rules as profile links; a video must be on
  YouTube or Vimeo, and is shown as a link, never embedded.
- A creator credit is public only after the person named accepts it. It
  gives no right to edit the page.
- The team's review note is shown to the owner only.
- Logos and gallery images follow the rules of profile photos (4 MB for the
  gallery, 10 images). Files are deleted when replaced, removed or when the
  project is deleted.

**Attempts are limited** (`src/features/auth/limits.ts`)

- Sign-in, sign-up, password reset, password change, account deletion,
  uploads, new projects, submissions, credit invitations and provider
  sign-in are counted per
  email, per address and per pair of both, in the database, so the limit
  holds across server instances.
- The counters are keyed hashes: no email or IP address is stored in them.
- The address comes only from the header named in `CLIENT_IP_HEADER`. Set it
  to the header your proxy overwrites (`x-forwarded-for` on Vercel). Without
  it, attempts are limited per email only.

**A small surface**

- The forms go through Server Actions, which validate with Zod and count
  attempts. The same operations on Better Auth's HTTP API are switched off
  (`disabledPaths` in `src/lib/auth.ts`), so they cannot be reached around
  the limits.
- Server Actions and Better Auth both reject requests from another origin.
- Modules that touch secrets or the database import `server-only`.

**Browser** (`next.config.ts`)

- Content Security Policy, no framing by other sites, `nosniff`, a strict
  referrer policy, a closed permissions policy, and HSTS in production.
- The session cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` over https.

**Secrets and dependencies**

- Environment variables are validated at start-up; the error never repeats a
  rejected value. `.env` is not committed.
- `pnpm audit` reports known vulnerabilities in dependencies.

## Known limits

- The Content Security Policy allows inline scripts. Next.js needs them to
  stream a page, and the per-request nonce that would replace them turns
  every static page dynamic.
- Sign-ups that never verify their email are not removed yet. Until they
  are, someone can hold an email they do not own: its owner cannot be
  impersonated, but has to use "recover password" to claim the account.
- Passwords are not checked against lists of leaked passwords.
