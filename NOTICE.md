# Notices

Plura is free software, licensed under the GNU Affero General Public License,
version 3 only (`AGPL-3.0-only`). The full text is in `LICENSE`.

## Third-party code

The files below contain adaptations under `AGPL-3.0-only`.

- `src/components/badge/` (all files)
- `src/components/favorite-heart/favorite-heart.tsx`
- `src/components/project-plaque/project-plaque.tsx`
- `src/components/project-plaque/project-plaque.css`
- `src/components/project-plaque/project-embed-banner.tsx`
- `src/components/rolling-number/rolling-number.tsx`
- `src/components/spark-burst/spark-burst.tsx`
- `src/components/vote-button/vote-button.tsx`
- `src/features/brand/` (all files except `brand-assets.tsx`)
- `src/features/map/map-explorer.tsx`
- `src/features/map/map-style.ts`
- `src/features/map/project-map.tsx`
- `src/features/onboarding/onboarding-success.tsx`
- `src/features/project-badges/project-badge-celebration-view.tsx`
- `src/hooks/use-toggle-animation.ts`
- `src/lib/badges.ts`
- `src/lib/motion.ts`
- `src/lib/project-badges.ts`

Changes made for Plura in December 2026 include porting the code from TanStack
Start to Next.js and from lucide and Base UI to Hugeicons and Radix. Plura
introduced its own mark and palette, replaced the Cabo Verde flag and related
references with Angola's, passed data into the welcome screen and celebration
as props, and renamed the "basalt" badge to "stone".

Country centres in `src/lib/country-centres.ts` use data from
[mledoze/countries](https://github.com/mledoze/countries) under `ODbL-1.0`.

## What the AGPL asks of anyone who runs Plura

Anyone who uses a modified version over a network must be able to get its
source code. A public deployment of Plura therefore has to link to the source
of the exact version it runs.

## Names and logos

The AGPL covers the code. It does not grant rights to the PLURA name, the
logos or the files in `brand/` and `public/brand/`. See `brand/README.md`.
