# Spinoff

One app goes viral. 500 copies appear overnight. This is the map of what happened next.

Wave 01 is TwoStrangers: a text-only stranger chat that launched on 4 December 2026, pulled
267M views on its launch post, and triggered the fastest copy-wave of the month. Every entry on
the map is a real site that shipped after it, with the creator's handle and the launch order
transcribed from the public index at https://allstrangers.pages.dev/ (read 15 December 2026).

## What is in here

- `/` - Wave 01 on the interactive map. Hover any card to light its path back to the original.
- `/wave/[slug]` - any wave by slug, ready for Wave 02 and beyond.
- `/admin` - passcode-gated review queue, bulk link importer, new-wave builder, manual health check.
- `/api/og` - the link preview card, drawn with `next/og`.
- `/api/cron/check-alive` - the live status pinger, `CRON_SECRET` protected.

## Stack

Next.js 15 (App Router), TypeScript strict, Tailwind v4, `@xyflow/react` with a branch-column
layout, Framer Motion springs, vaul drawers on phones, sonner toasts, lucide icons at 1.75px
stroke, `html-to-image` for the poster export.

## Storage

The app reads and writes JSON documents through one adapter in `src/lib/store.ts`:

| Environment | Backend |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` set | Vercel Blob |
| `GITHUB_STORE_TOKEN` + `GITHUB_STORE_REPO` set | a `store` branch in the repo |
| `DATABASE_URL` set | Postgres (`store_docs` table, drizzle schema in `src/lib/db/schema.ts`) |
| none of the above | local `.data/` folder |

The GitHub backend is the zero-provisioning option: each write commits one JSON document to a
separate branch, so nothing redeploys and the main branch stays clean. `vercel.json` disables
deployments for that branch.

To move to Postgres, point `DATABASE_URL` at a database and run
`psql $DATABASE_URL -f drizzle/0000_store_docs.sql`. Nothing else changes.

Reads never throw: if storage is unreachable the site falls back to the seed data committed in
`src/lib/data/wave-01.ts`, so the map can never go dark.

## Environment

```
ADMIN_SECRET          passcode for /admin
CRON_SECRET           bearer token for /api/cron/check-alive
BLOB_READ_WRITE_TOKEN optional, Vercel Blob storage
GITHUB_STORE_TOKEN    optional, repo-backed storage (contents:write on this repo)
GITHUB_STORE_REPO     owner/name for the repo-backed store
GITHUB_STORE_BRANCH   defaults to store
DATABASE_URL          optional, switches storage to Postgres
NEXT_PUBLIC_SITE_URL  canonical URL used in share links
```

## Scripts

```
npm run dev        local server
npm run typecheck  tsc --noEmit
npm run build      production build
```

## Adding a wave

Open `/admin` -> New wave, fill the original app and the slug, then paste 10-50 links into Bulk
paste, hit Grab Details, tag each one with a branch and a badge, and publish.

## Credits

Facts: https://allstrangers.pages.dev/. Built by sameerizz.
