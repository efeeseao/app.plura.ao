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

## Profiles

Everyone who finishes onboarding gets a public profile at `/@username`,
with a username suggested from their name. The settings live at
`/definicoes`: profile and photo, onboarding answers, password and open
sessions, and deleting the account.

Profile photos are stored with UploadThing. Set `UPLOADTHING_TOKEN` to
enable uploads; without it the profile shows the photo from Google or
GitHub, or the initial of the name.

## Publishing a project

A member starts a project from `/projectos/meus`. It is born a private
draft that saves itself, and is filled in over four steps: the essentials,
the presentation (description, logo, gallery, video), links and details,
and creators. Nothing is required to save; a name, a short description, a
main category, a stage and an availability are required to send it.

Sending a project puts it **in review**. Until the administration area
exists, the team reviews from the command line:

```bash
pnpm project:review                              # what is waiting
pnpm project:review <slug> approve
pnpm project:review <slug> changes "what to fix"
pnpm project:review <slug> reject "why"
```

An approved project is public at `/projectos/<slug>` and listed on the
profiles of its owner and of the creators who accepted a credit. On a
published page the owner can change the optional details at once; the name,
descriptions, categories and links stay as approved until change proposals
with review exist. The owner can withdraw a project, and delete one that is
not public.

## Exploring projects

Anyone can explore published projects, with or without an account. Drafts and
projects in review are never listed.

| Address                          | What it shows                                                        |
| -------------------------------- | -------------------------------------------------------------------- |
| `/`                              | This week's projects, the earlier ones, and a side column of numbers |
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
- The map code in `src/features/map` is adapted from Hub Digital Cabo Verde
  (AGPL-3.0-only). Country centres come from mledoze/countries (ODbL-1.0).
- The pages are as wide as the header, so their content starts where the
  logo does: explore, the categories and a project's page have a side column.

## Supporting projects

Anyone signed in can vote for or against a published project, once, and can
change or take back the vote. The balance (votes for minus votes against) is
public and shown between the two arrows.

- Each vote is a row in `project_vote`. A project's `upvotes`, `downvotes`
  and `score` are recounted from those rows, in the same transaction, every
  time a vote changes (`src/features/votes/store.ts`). They are never adjusted
  on their own.
- The rules are checked on the server: only published projects, never the
  owner or a credited creator, and a limit on how fast one person can vote.
- A vote can be marked `valid = false` in the database to leave it out of the
  totals without deleting it. There is no screen for that yet.
- Clicking a vote without a session leads to signing in. The click is kept in
  a short-lived cookie and recorded when the person comes back
  (`/api/votos/pendente`).
- The home page ranks the projects of the last seven days by balance. Explore
  and the category pages can order by "Mais apoiados".
- A project's page lists who supports it. A profile lists the projects its
  person supports. Votes against are never attributed to anyone in public.
- The owner sees votes for and against in "Os meus projectos".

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
- Anyone signed in can report a comment, once, with a reason. Until the
  administration area exists the team works from the terminal:

  ```bash
  pnpm comment:moderate              # lists the reported comments
  pnpm comment:moderate <id> hide    # out of the conversation, reversible
  pnpm comment:moderate <id> show
  pnpm comment:moderate <id> delete  # for good, with its replies
  ```

- The owner of a project is emailed about a new comment, and the author of a
  comment about a reply. Each can be turned off in "Preferências". Nobody is
  emailed about what they wrote themselves, or twice about the same comment.
- Comments are plain text: nothing in them is ever treated as markup.
- Lists show how many comments a project has, and a profile shows its
  person's recent comments.
- When an account is deleted its comments go with it, by the same rule as
  deleting them one by one.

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
