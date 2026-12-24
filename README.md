# Plura

Next.js (App Router, Server Actions), Prisma, PostgreSQL on Neon, Tailwind CSS,
shadcn/ui and Hugeicons. Better Auth, UploadThing and Resend are added with the
flows that need them.

## Running it

1. `pnpm install`
2. Copy `.env.example` to `.env` and paste the two Neon connection strings.
3. `pnpm dev` and open http://localhost:3100

## Database

- `prisma/schema.prisma` holds the data model.
- `pnpm db:migrate` creates and applies a migration during development.
- `pnpm db:generate` regenerates the Prisma client (also runs after install).
- `src/lib/db.ts` exports `db()`, the client the app uses.

## Authentication

Better Auth, with the pages `/entrar`, `/registar`, `/recuperar-palavra-passe`
and `/repor-palavra-passe`. `/conta` is a temporary page that needs a session.

- `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` are required.
- Without `RESEND_API_KEY` and `EMAIL_FROM`, development prints each email in
  the terminal, with its link. In production, sending an email without them is an error.
- "Continue with Google" and "Continue with GitHub" appear only when that
  provider has its two variables set. The callback addresses are in `.env.example`.

### Security rollout

- Apply the Prisma migration before deploying the version that introduces staff
  MFA. Staff can enrol an authenticator at `/definicoes/seguranca` and save
  their recovery codes. After the administrators have enrolled and tested
  access, set `STAFF_MFA_REQUIRED=on` to require a second factor for bans, role
  changes and access to the waitlist e-mails. These operations also require
  a session less than 15 minutes old.
- Project uploads are disabled by default. Leave `PROJECT_UPLOADS_ENABLED=off`
  while using the free UploadThing plan. When private ACL overrides are available,
  enable them in UploadThing and set `PROJECT_UPLOADS_ENABLED=on`. Keep the
  existing UploadThing default for profile and campaign images. Once the
  application serves `/api/project-media/[key]`, preview the number of old
  project files with
  `node --env-file=.env scripts/privatize-project-media.mjs`. Add `--apply` to
  make those files private and update their database URLs. Verify an old public
  URL, a published image and a draft image after the migration. Old URLs may
  remain available in caches until those caches expire or are purged.
- Production sends the candidate script policy in report-only mode. Check
  browser developer tools for violations before enforcing a stricter policy.
- Review previously linked Google and GitHub accounts against the team's
  account ownership records. New links require a recent session and a verified
  address that matches the account.

## Profiles

Everyone who finishes onboarding gets a public profile at `/@username`,
with a username suggested from their name. The settings live at
`/definicoes`: profile and photo, onboarding answers, password and open
sessions, and deleting the account.

Profile photos are stored with UploadThing. Set `UPLOADTHING_TOKEN` to
enable uploads; without it the profile shows the photo from Google or
GitHub, or the initial of the name.

A person's badges are listed on their profile, and one of them goes beside
their name there, in comments and on project pages. They choose which in
the settings, or none; with nothing chosen it is the highest one they hold
(`shownBadge` in `src/lib/badges.ts`). The badges for the order of arrival
are given automatically. "Fundador" and "Maintainer" are given and taken
back by an administrator under "Utilizadores", and the person is told.

## Publishing a project

A member starts a project from `/projectos/meus`. It is born a private
draft that saves itself, and is filled in over four steps: the essentials,
the presentation (description, logo, gallery, video), links and details,
and creators. Nothing is required to save; a name, a short description, a
main category, a stage and an availability are required to send it.

Sending a project puts it **in review**, where the team decides it in the
administration area (see below). With review turned off, or for a creator
the team trusts, it is published at once.

An approved project is public at `/projectos/<slug>` and listed on the
profiles of its owner and of the creators who accepted a credit. On a
published page the owner can change the optional details at once. The owner
can withdraw a project, and delete one that is not public.

### Changing a published project

The name, descriptions, categories and links define what the team approved,
so a change to them is a **proposal** (`project_revision`), kept apart from
the page:

- The form saves the proposal by itself and shows it to the owner; the
  public keeps reading the approved page.
- The owner sends it from the last step. While the team has it those fields
  are locked; the owner can take it back, or discard it.
- The team sees each changed field as it is now and as proposed, then
  approves or sends it back with a written reason. Approving makes it the
  public page. The address never changes, even when the name does.
- A proposal that would leave the page incomplete is not sent.
- With review off, or for a trusted creator, sending applies the changes at
  once.

A project that shares a link with another one gets a warning, never a
refusal. `linkKey` in `src/features/projects/links.ts` reduces a link to
where it leads, so that "http", "www.", capitals, a last slash and tracking
parameters make no difference. The owner sees the public projects with the
same link in the editor, and the reviewer sees those and the ones waiting
in the queue.

## Exploring projects

Anyone can explore published projects, with or without an account. Drafts and
projects in review are never listed.

| Address                          | What it shows                                                        |
| -------------------------------- | -------------------------------------------------------------------- |
| `/`                              | The week's ranking, the most supported, the newest, and some numbers |
| `/projectos`                     | Search and filters, 12 projects to a page, newest first by default   |
| `/projectos/categorias`          | Every category, with how many projects each has                      |
| `/projectos/categorias/[key]`    | The projects of one category, main or secondary                      |
| `/mapa`                          | A map of Angola by province, and of the world for the diaspora       |
| `/sitemap.xml` and `/robots.txt` | The public pages for search engines; private pages are kept out      |

- The search ignores accents and case, and every word must match. It looks
  through the name, both descriptions and the names of the categories. That
  text is kept in `project.searchText`, written whenever a project is saved or
  sent for review (`src/features/projects/search.ts`).
- The filters live in the address (`?q=...&fase=idea&provincia=huambo`), so a
  filtered search can be shared. Values that are not known are ignored.
- The home page has a search box in the header, the projects of the last
  seven days, the ones before, and a side column: Plura in numbers, what
  projects are looking for, the busiest categories and the first members.
- The map is drawn with MapLibre from OpenFreeMap vector tiles (OpenStreetMap
  data), with no key. A marker gathers the projects of a province, or of a
  country when the world is seen from far away. Positions are the middle of
  the province or country each project declared, never an address. Opening
  the map makes the visitor's browser ask `tiles.openfreemap.org` for the
  tiles, which is the one outside host the security policy allows for it.
- The map's worker file is copied from the package into `public/vendor` on
  install (`scripts/copy-map-worker.mjs`).
- The map code in `src/features/map` includes adaptations under
  `AGPL-3.0-only`, documented in [NOTICE.md](NOTICE.md). Country centres
  come from mledoze/countries (ODbL-1.0).
- The pages are as wide as the header, so their content starts where the
  logo does: explore, the categories and a project's page have a side column.

## Supporting projects

Anyone signed in can support a published project once and withdraw that
support. Only valid supports count towards the public total or the
"Mais apoiados" order.

- Each support is stored in `project_vote`. The project's support total is
  recounted in the same transaction whenever a support changes.
- The rules are checked on the server. The project must be published, its owner
  and credited creators cannot support it, and the action is rate limited.
- Administrators can invalidate or restore supports. The previous negative
  votes are retained as legacy records and do not count.
- Clicking support without a session leads to signing in. The pending action
  is recorded after sign-in or onboarding (`/api/votos/pendente`).
- A project's page lists its supporters. A profile lists the projects its
  member supports. The owner sees the total in "Os meus projectos".

## Comments

Anyone signed in can comment on a published project and answer a comment.
Replies go one level deep.

- A comment is a row in `project_comment`; a reply has a `parentId`. The
  project's `commentCount` is recounted from the comments people can read.
- The author can edit a comment (it then shows as edited) and delete it. A
  comment with replies is emptied and marked deleted, so the replies keep
  their place; it goes for good when its last reply does.
- Comments by the project's owner or a credited creator are marked "Criador".
- A comment can be voted for, once per person and never by its author. The
  most voted come first; replies stay in the order they were written.
- Anyone signed in can report a comment, once, with a reason. The team
  handles the reports in the administration area.
- The owner of a project is emailed about a new comment, and the author of a
  comment about a reply. Each can be turned off in "Preferências". Nobody is
  emailed about what they wrote themselves, or twice about the same comment.
- Comments are plain text: nothing in them is ever treated as markup.
- Lists show how many comments a project has, and a profile shows its
  person's recent comments.
- When an account is deleted its comments go with it, by the same rule as
  deleting them one by one.

## Announcements

Publishing a project gives it a permanent page and does not declare it new.
**Announcing** is a separate, optional act: it tells the community there is
something new, and it is what puts a project in a week's ranking. A product
that is three years old can join the directory today without pretending it
was launched today.

- Three kinds: **presentation** (also for an idea or a waiting list),
  **first version** (once per project, and only for something people can
  try) and **important update**.
- The owner of a published project announces from "Os meus projectos". One
  public announcement per project per week; the database enforces it.
- Announcements have their own review switch, on by default and apart from
  the one for projects. A trusted creator's announcement is public at once.
  An announcement competes in the week it is **approved** in, never the one
  it was sent in: a slow review does not cost the creator their week.
- Anyone signed in supports an announcement, once, and can take the support
  back. Supporting an announcement and voting on a project are separate:
  one never changes the other. A project's own people cannot support it.
  Supports close with the week.
- When an announcement goes public, the people who support the project are
  notified.
- `/anuncios` lists the newest of every project; each project's page lists
  its own. The team can hide an announcement and restore it.

A project can also declare the month it became **available** ("Disponível
desde"), shown beside the date it was published on Plura.

## Publicity and sponsors

Publishing a project is free. The platform is paid for by sponsors and by
publicity in a few fixed spaces, all managed by the administration at
`/admin/publicidade`.

- **Banner**: one line above every page.
- **Carousel**: slides at the top of the home page. They stop moving for
  whoever asked for less motion, while pointed at or focused, and on pause.
- **Card**: one card after the third project of the explore and category
  lists, and beside each project. With several on air, one is picked per
  visit.
- **Sponsors**: of the whole platform (in the foot of every page and at
  `/patrocinadores`) or of one category (also at the top of that category).
- A promotion has a first day, an optional last day (in Luanda's days), a
  position and a pause. Each change is written to the audit log.
- Paid content is always labelled "Patrocinado" with the name of who pays,
  and its links carry `rel="sponsored"`. Plura's own notices use the same
  spaces without the label.
- Publicity never enters a ranking and never changes the order of projects.
- The administration sees, for each promotion and sponsor, how many people
  saw it, how many clicked and the click rate, for 7 days, 30 days and all
  time. It is counted like project metrics: once per person per day, with
  no cookie and no stored address, without the team and without robots. A
  space counts as seen once half of it has been on screen; a slide of the
  carousel counts when it is the one showing.
- Images are sent through UploadThing or given by an https address.

## Featured projects

Publishing a project is free. The one thing an owner can pay for is to have
a published project featured for a period.

- The owner asks in "Os meus projectos" with the period wanted and a note.
  The price and the payment are settled with the team outside the site:
  there are no prices and no online payments in the code.
- An administrator approves the request with a first day and a number of
  days, or refuses it with a reason. An administrator can also feature a
  project directly, and end a feature before its last day.
- A featured project shows in a labelled section of the home page, above
  the lists of explore and of its own category, and its page says that it
  pays to be featured. Every one of these carries "Em destaque · Patrocinado".
- A feature gives no votes, never enters a ranking and never changes the
  order of a list. With several on air, the order changes from visit to visit.
- In the ordinary lists a featured project keeps its place and carries a
  small "Em destaque" mark beside its name. The ranking of the week has none.
- The owner and the team see how many people saw the feature and how many
  clicked, counted like publicity. The owner's own views are left out.
- When the period ends on its last day the owner gets a notification and an
  email with what the feature reached, once. It is sent by the daily call to
  `/api/cron/ranking` and, failing that, by the next visit to the home page.

## Favourites

Anyone signed in can save a published project to a private list and come
back to it at `/favoritos`, ordered by when it was saved or by name and
narrowed by category.

- The button is on the project's page and, from tablet width up, beside the
  votes on every card. An owner is not offered their own project.
- Saving without a session leads to sign-in; once in, the project is saved
  and the person is back on it, as with a vote.
- The list is private. A project's owner sees only how many people saved
  it, on the metrics page, never who.
- Whoever saved a project is notified when it publishes an announcement.
  Someone who also supports it is told once.
- A saved project that stops being public leaves the list and returns to it
  if it is published again.

## Creator metrics

The owner of a published project sees how many people viewed its page and
followed its links, and how many saved it: the last 7 days on "Os meus projectos", and 7 days, 30
days and all time on a page of its own, with visits per day, clicks per
link and where the visits came from. Nobody else sees a project's numbers;
the team sees the totals of the whole platform.

- One visit per person per project per day, and one click per person per
  link per day, in Luanda's days.
- Not counted: the owner, the credited creators, the team, and programs
  recognised by the name their browser gives (crawlers, link previews).
- The page reports the visit itself, so a request that runs no script is
  not a visit. The address answers the same whatever it decided.
- No cookie and no stored address. A visitor is a keyed hash of the account,
  or of the address and browser, made with a secret that is created each day
  and deleted the next: nobody can be followed from one day to another.
  People on one network with the same browser may count as one.
- Of another site only the domain is kept as the source, never the page.
- A visitor without an account is counted only when `CLIENT_IP_HEADER` is
  set, because without an address to trust there is nobody to tell apart.

## Weekly ranking

Each week has a ranking of the projects that announced in it. `/ranking`
shows the week in progress and `/ranking/2026-W51` a closed one.

- A week runs from Monday 00:00 to Sunday 23:59 in Luanda time, and is named
  by its ISO week. The time zone is shown wherever the ranking is.
- The order is the valid supports of each announcement, which start from
  zero for everyone: votes a project gathered before do not count. Between
  equals, the one announced first comes first.
- Closing a week writes its first 20 places to `ranking_week` and
  `ranking_entry`, with the project, the announcement and the supports it
  had when the week ended. Supports given after the end do not count. From
  then on the week is a record: renames, hiding or deleting change nothing
  in it.
- The week closes by itself on the first visit after it ends, exactly once.
  To close it on time, set `CRON_SECRET` and have a scheduler call
  `/api/cron/ranking` with `Authorization: Bearer <secret>` just after
  Monday 00:00 in Luanda (Sunday 23:00 UTC). Without the secret that address
  answers "not found". Each close is written to the audit log.

### Project badges

Badges belong to the project and are shown on its page, under "Conquistas".

- **1st, top 3 and top 10 of the week**: given at the close, to projects
  whose announcement has at least 5 supports.
- **10, 50, 100 and 500 supports**: given with the vote that reaches the
  mark, and kept even if votes are taken back later.
- **Pioneer**: the first 100 projects published, numbered in order. A number
  is never given twice.
- **Team's choice** and **project of the month**: given and taken back by an
  administrator in the administration area. One project per month.

The owner is notified of every badge, and on their next visit sees it
celebrated over the page, once. Several badges are shown one after the
other, oldest first.

## Notifications

A bell in the header shows what a person has not read yet, with the latest
few; `/notificacoes` lists the rest. Opening a notification marks it as
read and goes to what it speaks of.

- People are told about comments on their projects, replies to their
  comments, votes in favour of their projects, invitations to be credited
  and the answers to them, and every decision of the team that concerns them.
- The team is told when a project enters the review queue and when a comment
  is reported.
- Votes and reports add up: while a notification is unread, the next event
  updates its count instead of adding a line. The count is taken from the
  records, so a vote withdrawn and given again is still one.
- Nobody is notified about what they did themselves.
- A notification keeps its own text and address, written when it happened.
  Only addresses inside the site are ever followed.
- Read notifications are deleted after 90 days.
- Emails are separate and keep their own switches in "Preferências".

## Administration

The team works at `/admin`. Anyone else who opens it gets "not found".

There are two roles. A **moderator** reviews projects and proposed changes,
moderates comments and archives reports. An **administrator** also hides projects, invalidates votes,
sanctions accounts, changes roles and turns review on and off.

Create the first administrator with the seed. Put `ADMIN_EMAIL` and
`ADMIN_PASSWORD` (12 characters or more, of your own choosing) in `.env`,
then:

```bash
pnpm db:seed
```

If the email already has an account it is only promoted, and no password is
needed. Running the seed again changes nothing. Remove `ADMIN_PASSWORD`
from `.env` once the account exists.

Put the password in double quotes: without them, everything after a `#` is
read as a comment. A team account skips the welcome steps and lands in
`/admin` when it signs in.

### Demonstration data

After applying the migrations, add the demo data to the database configured
in `DATABASE_URL`:

```bash
pnpm db:seed:demo
```

The seed adds fictional members and verified profiles, published projects and
moderation drafts, announcements, a closed ranking, achievements, project
votes and ratings, private feedback, comments, favourites, featured periods,
sponsors, traffic and launch records. It inserts all fixtures in one
transaction. On an existing demo installation the command adds missing
carousel examples and preserves the other records. The seed sends no email
and does not change the site's launch or maintenance settings.

To sign in as the demo project owner, set a unique
`PLURA_DEMO_PASSWORD` (at least 12 characters) before the first run. The
account is `demo-plura-ana@example.test`. Without the variable, the seed adds
the members as fictional profiles without login credentials. The administrator
seed remains available separately.

- **Review queue**: oldest first. The team opens the page as the public
  will see it, then approves, asks for changes or rejects. Sending a
  project back always takes a written reason.
- **Review switch**: on by default. Turning it off publishes new projects
  at once and takes nothing that is already public off the air.
- **Trusted creators** publish without waiting, even with review on.
- **Reports**: anyone signed in can report a project or a profile, once
  each, with a reason and an optional note that only the team reads. Nobody
  reports what is theirs. The team sees them grouped by target, most
  reported first. Archiving closes the reports and touches nothing else;
  hiding the project or the account closes them too.
- **Comments**: reports are grouped by comment, and one decision closes them
  all. Hiding is reversible and is the default; deleting is for what should
  not stay readable.
- **Projects**: a published project can be hidden and restored. Its votes,
  comments and dates stay as they were.
- **Votes**: each vote is listed with the age the account had when it voted.
  Two signals are flagged: an account that voted within 10 minutes of being
  created, and voters of the same project who signed in from the same
  origin. Addresses are compared and never shown. Both are signals, not
  proof: a household or an office shares an origin too. A suspicious vote
  is invalidated, never deleted, and can be restored.
- **Accounts**: hiding takes the public profile away and can be undone. The
  account's published projects and its comments go out of sight with it,
  marked so that exactly those come back when the account is restored; what
  the team had hidden one by one stays hidden. While hidden, the person can
  sign in and see their content, but cannot publish or comment, and a
  project of theirs cannot be restored on its own.
  Banning ends every session and stops the account signing in; it cannot be
  undone from the interface. Accounts are never deleted from here.
- Nobody is sanctioned in secret: every decision that touches a person is
  emailed to them with the reason the team wrote.
- An administrator cannot act on their own account, and the last
  administrator cannot be demoted or banned.
- **Audit log**: every action is written to `audit_log` in the same
  transaction as the action, with who, what, why and when. The application
  has no way to change or delete an entry.

### The team's numbers

"Números" in the administration answers whether the directory is alive,
over 7, 30 or 90 days. The main measure is published projects with real
interaction: a valid support, a comment or a click on one of their links.
Beside it are the activation funnel of new accounts, the answers to "how
did you find us", what visitors did on project pages, and how the review
is going. The arithmetic is in `src/features/insights/rules.ts`, and the
page shows counts only: no name, email or text.

The time to a decision runs from when a project was sent to the decision
in the audit log. A project sent again afterwards keeps only its last
sending date, so the earlier round is left out, not guessed.

## Feedback in the interface

- A button whose action is running shows a spinner and ignores another
  press: pass `pending` to `Button`. A form sent straight to a Server
  Action uses `FormButton`, which reads the form's own status.
- What was done and what could not be done show as toasts (Sonner, in
  `src/components/ui/sonner.tsx`). A problem with one field stays next to
  that field, and so does an error inside an open dialog, where a toast
  would be hidden from screen readers.
- A message left by a redirect (`?aviso=`) is shown once by `FlashToast`
  and taken out of the address.

## When something is not there or goes wrong

Every such page uses `StatusPage`, so they look and read alike.

- **404**: `src/app/not-found.tsx` for any unknown address, with the site's
  header and footer. Projects and profiles have their own wording.
- **500**: `src/app/error.tsx` replaces a page that broke. It offers to try
  again and shows the reference that matches the server's log, never the
  cause. `src/app/global-error.tsx` is the last resort, for when the frame
  of the site itself broke.
- **403**: a moderator who opens a page that is the administrators' alone
  goes to `/admin/sem-permissao`. Anyone outside the team still gets a 404
  there, so the administration is not revealed.
- **Maintenance**: an administrator closes the site from the summary of the
  administration; `MAINTENANCE_MODE=on` does the same from the environment,
  for when the database is what is being worked on. `src/proxy.ts` then
  answers everyone but the team with the notice and a 503 with
  `Retry-After`, and refuses anything that is not a page view. Signing in
  and `/admin` stay open. The switch takes a few seconds to reach every
  server, as each asks the database at most once in five seconds.
- **No connection**: a toast stays on screen while the device is offline.
- **Loading**: the fallbacks are skeletons from `src/components/skeleton.tsx`,
  shaped like what is coming and announced once to screen readers.

## Before the launch, and deploying

Until the site opens, everyone but the team is sent to `/em-breve`: a
countdown and a waiting list. The moment comes from the administration or,
before anyone set one there, from `LAUNCH_AT`. `src/proxy.ts` compares it
with the clock on every request, so the site opens by itself. The rules are
in `src/features/launch/rules.ts`.

The first creators come in earlier. An administrator invites addresses in
"Convites", and until the opening an account can only be created for an
invited address, by the form or through Google and GitHub
(`maySignUp` in `src/features/launch/settings.ts`). An invited person who
signs in uses the whole site, so the first projects are published before
the public arrives. Taking an invitation back sends that account to the
countdown again.

[DEPLOY.md](DEPLOY.md) has the steps for production: the variables, the
first deploy on Vercel, the domain and the scheduler. `pnpm preflight`
checks the environment, and `/api/health` says whether the application
reaches its database.

## Terms and privacy

`/termos` and `/privacidade` are written in the two pages, over one layout
(`src/features/legal`). They describe what the code does: what is collected,
where it is kept, who it is shared with and what deleting an account
removes. A change to any of that means changing the text and
`LEGAL_UPDATED` in the same commit. The contact address is `LEGAL_CONTACT`.

The site sets no advertising or tracking cookies, which is why it has no
cookie banner. Adding a third party that does would change that.

## Search engines and assistants

- **Metadata**: every public page builds its title, description, canonical
  address and share card with `pageMeta` (`src/lib/seo.ts`). Pages that are
  nobody's to find spread `hiddenFromSearch`.
- **Structured data**: `src/lib/structured-data.ts` describes the site, a
  project, a profile, a category trail and the questions of `/sobre` in
  schema.org terms. Only what the page itself shows goes in.
- **Share cards**: `/og`, `/og/projecto/[slug]` and `/og/perfil/[username]`
  draw a 1200 by 630 picture. A project with a cover uses its cover.
- **robots.txt**: public pages are open to search engines and to assistants
  that answer with a link (`ANSWER_BOTS`). Crawlers that collect pages to
  train models (`TRAINING_BOTS`) are refused. Both lists are in
  `src/app/robots.ts`.
- **llms.txt**: `/llms.txt` is a plain guide to the site with the published
  projects, for assistants that read pages to answer people.
- **Crawlers that run no script** get the title and description in `<head>`
  from the first byte: see `htmlLimitedBots` in `next.config.ts`.
- **Ownership**: set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION`
  to prove the site is yours to each search engine, then submit
  `/sitemap.xml` there.

Addresses in all of the above start at `BETTER_AUTH_URL`, which must be the
public address of the site in production.

## Speed

The site is meant to be usable on a 2G connection. What keeps it so:

- **Pictures** go through `RemoteImage`, which sends them at the size they
  are shown, in AVIF or WebP, from the hosts in `src/lib/image-hosts.ts`.
  Do not use a bare `<img>` for anything uploaded.
- **Links** come from `@/components/link`, not `next/link`. On 2G, or with
  data saving on, it does not fetch pages ahead of the click.
- **Scripts**: what a button needs in the browser lives apart from the
  validation of its form (`score.ts`, `labels.ts`, `limits.ts`,
  `reasons.ts` beside each `rules.ts`), so a page with a vote button does
  not download zod. A client component should not import a `rules.ts` or a
  `schema.ts` unless it is a form.
- **Rare things load when needed**: the badge celebration, with its
  confetti, is fetched only when there is one to show.
- **Database trips** of a page are asked for together (`Promise.all`), not
  one after the other. Each is a round trip, so host the application in the
  same region as the database.
- **Layout**: a page reserves a screen of height while it loads, so nothing
  jumps when the content arrives.

## Themes

The site follows the device's theme until the person chooses light or dark
with the button in the header. The choice is kept in the browser
(`localStorage`, key `plura-tema`), so it holds for that device and is not
tied to the account.

- A small script in `<head>` (`themeScript`) sets the `dark` class before
  the page is painted, so there is no flash of the wrong theme.
- Colours come from the tokens in `globals.css`. Use `bg-primary`,
  `text-foreground` and the like; `bg-navy` and `text-navy` stay the same in
  both themes and are only for surfaces that carry their own pair, such as
  lime with navy text.
- The map keeps its light tiles in both themes.

## Security

`SECURITY.md` describes what protects the app and how to report a problem.
Before deploying, set `CLIENT_IP_HEADER` to the header your proxy uses for
the visitor's address, so attempts are limited per address as well as per email.

## Checks

`pnpm check` runs formatting, lint, types and tests. Git hooks run lint and
formatting on commit, check the commit message (Conventional Commits) and run
types and tests on push.

## Brand

The logo is in `src/components/brand/logo.tsx`, the SVG files in `brand/` and
the manual at `/brand`.

## Licence

Plura is free software under the GNU Affero General Public License, version 3
only (`AGPL-3.0-only`): see `LICENSE`. Parts of it are adapted from Hub
Digital, under the same licence: `NOTICE.md` lists them.

The licence covers the code, not the PLURA name or logos.
