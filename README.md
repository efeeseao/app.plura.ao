# Plura

Next.js (App Router, Server Actions), Prisma, PostgreSQL on Neon, Tailwind CSS,
shadcn/ui and Hugeicons. Better Auth, UploadThing and Resend are added with the
flows that need them.

## Running it

1. `pnpm install`
2. Copy `.env.example` to `.env` and paste the two Neon connection strings.
3. `pnpm dev` and open http://localhost:3000

## Database

- `prisma/schema.prisma` holds the data model.
- `pnpm db:migrate` creates and applies a migration during development.
- `pnpm db:generate` regenerates the Prisma client (also runs after install).
- `src/lib/db.ts` exports `db()`, the client the app uses.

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
