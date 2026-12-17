# Deploying Plura

Plura runs on Vercel, with the database on Neon. This is the order to follow
the first time. Nothing here is done by the code for you except where it
says so.

## 1. Before the first deploy

1. **Database region.** The Neon database is in `us-east-1`. `vercel.json`
   runs the functions in `iad1`, which is the same place, so each query
   takes a few milliseconds instead of a few hundred. If the database moves,
   change `regions` to match.
2. **Email.** In Resend, add the domain `plura.ao` and create the DNS
   records it shows (SPF and DKIM). `EMAIL_FROM` must use that domain, such
   as `Plura <ola@plura.ao>`. Without a verified domain Resend only delivers
   to your own address.
3. **Sign-in providers**, if used. In Google Cloud and in GitHub, add the
   production callback addresses:
   - `https://plura.ao/api/auth/callback/google`
   - `https://plura.ao/api/auth/callback/github`
4. **Uploads.** In UploadThing, use a production app and its token.

## 2. Environment variables

Set these in Vercel, under Project, Settings, Environment Variables, for the
Production environment. `pnpm preflight` checks a set of variables and names
what is missing, without printing any value; the production build runs it
and stops when something required is missing.

| Variable                                             | Required      | What it is                                                                 |
| ---------------------------------------------------- | ------------- | -------------------------------------------------------------------------- |
| `DATABASE_URL`                                       | yes           | The pooled Neon connection.                                                |
| `DIRECT_URL`                                         | yes           | The direct Neon connection, for migrations.                                |
| `BETTER_AUTH_SECRET`                                 | yes           | 32 characters or more. `openssl rand -base64 32`. Not the development one. |
| `BETTER_AUTH_URL`                                    | yes           | `https://plura.ao`, with no path and no slash at the end.                  |
| `RESEND_API_KEY`                                     | yes           | From Resend.                                                               |
| `EMAIL_FROM`                                         | yes           | A sender on the verified domain.                                           |
| `UPLOADTHING_TOKEN`                                  | yes           | From UploadThing.                                                          |
| `CRON_SECRET`                                        | yes           | 24 characters or more. Vercel sends it to the scheduled call by itself.    |
| `CLIENT_IP_HEADER`                                   | yes           | `x-forwarded-for` on Vercel.                                               |
| `LAUNCH_AT`                                          | before launch | When the site opens, such as `2027-01-15T09:00:00+01:00`.                  |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`           | optional      | Both or neither.                                                           |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`           | optional      | Both or neither.                                                           |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | optional      | From each search console.                                                  |
| `MAINTENANCE_MODE`                                   | optional      | `on` closes the site whatever the administration says.                     |

Preview deployments should point at a separate Neon branch, never at the
production database. They do not run migrations and tell search engines to
stay away.

## 3. The first deploy

1. Import the repository in Vercel. `vercel.json` already sets the
   framework, the region, the build command and the schedule.
2. Set `LAUNCH_AT` **before** deploying to production. Without it, and with
   no date set in the administration, the site is open to everyone as soon
   as it is live.
3. Deploy. The production build checks the environment, applies the
   database migrations (`prisma migrate deploy`) and builds the site.
4. Create the first administrator, once, from your machine with the
   production variables loaded:
   `ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... pnpm db:seed`
5. Open `https://<the deployment>/api/health`. It answers
   `{"status":"ok"}` when the application reaches its database.

## 4. The domain

1. In Vercel, under Project, Settings, Domains, add `plura.ao` and
   `www.plura.ao`, and set `www.plura.ao` to redirect to `plura.ao`.
2. At the registrar of `plura.ao`, create the records Vercel shows for each
   (an A record for the apex and a CNAME for `www`). Use the values on that
   screen: they are the ones Vercel checks.
3. Wait for both to show as valid. The certificate is issued by itself.
4. Confirm `BETTER_AUTH_URL` is `https://plura.ao`, and redeploy if it was
   changed: canonical addresses, the sitemap, share cards and the links in
   emails all start there.

## 5. The scheduler

`vercel.json` calls `/api/cron/ranking` every day at 23:05 UTC, which is
00:05 in Luanda. On Monday that closes the ranking week; every day it tells
the owners whose featured period ended. Calling it more than once changes
nothing.

- On the Hobby plan a schedule runs once a day and may start any time
  within its hour. The week still closes right: the close uses the week's
  own end, not the time of the call, and the first visit after the end
  closes it too.
- To check it, in Vercel open Project, Settings, Cron Jobs and run it once.
  It answers with how many weeks and features it closed.

## 6. Before the launch

Until `LAUNCH_AT`, or the date set in the administration, everyone but the
team is sent to `/em-breve`: a countdown and a form to leave an email. The
team signs in at `/entrar` and uses the whole site.

- The date can be moved, or the site opened at once, under Administration,
  Summary, "Abertura do site". What is set there wins over `LAUNCH_AT`.
- Invite the first creators under Administration, "Convites". Only invited
  addresses can create an account before the opening, and those accounts
  use the whole site, so the first projects are there on the first day.
- The site opens by itself at the moment set. Nobody needs to be awake.
- After it opens, send the notice to the waiting list under Administration,
  "Lista de espera". It goes out 100 addresses at a time, once per address.

## 7. After the launch

- Add the site in Google Search Console and Bing Webmaster Tools, verify
  it with the two variables above, and submit `https://plura.ao/sitemap.xml`.
- Point an uptime monitor at `https://plura.ao/api/health`.
- To close the site for a while, use the maintenance switch in the
  administration, or `MAINTENANCE_MODE=on` when the database itself is what
  is being worked on.

## Checklist

- [ ] Resend domain verified, `EMAIL_FROM` on it
- [ ] Callback addresses added for each sign-in provider in use
- [ ] All required variables set for Production
- [ ] `LAUNCH_AT` set before the first production deploy
- [ ] Deployed, `/api/health` answers ok
- [ ] First administrator created, can sign in
- [ ] `plura.ao` and `www.plura.ao` valid, `www` redirects
- [ ] A visitor who is not signed in lands on `/em-breve`
- [ ] The scheduled call ran once by hand and answered
- [ ] A test email arrives (ask for a password reset)
