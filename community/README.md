# Community API

A Cloudflare Worker at `api.garbage.yukai.dev` that takes visitors' reports (details about a stop, places that take recycling), keeps them in D1 until the owner reviews them, and serves the approved ones to the map.

| Route | What |
|---|---|
| `GET /v1/community/:city` | Approved stop notes and places for a city (`CommunityData` in `src/community/schema.ts`), cached 5 minutes |
| `POST /v1/reports` | A new report. Needs a Turnstile token; 10 a minute and 20 a day per visitor |
| `POST /v1/reports/:id/vote` | `{"vote":"confirm"\|"dispute"}`; one per visitor per report per day. 3 disputes take a report off the map |
| `GET /admin` | Review dashboard, behind Cloudflare Access |

Validation lives in `src/community/schema.ts`, shared with the app (the form checks with the same function). Keep it dependency-free.

## Trust model

1. **Before sending**: Turnstile, a per-minute rate limit and a daily cap, keyed by a daily HMAC of IP + User-Agent (`sourceHash`). The IP itself is never stored.
2. **Review**: every report starts `pending`; nothing is public until approved in `/admin`. Fields can be edited before approving. "駁回並封鎖來源" rejects everything that source sent today and blocks it for the rest of the day (the hash rotates daily).
3. **After publishing**: visitors vote "still true" (moves the confirmed date) or "it's changed". `DISPUTE_LIMIT` disputes move a report to the 被回報有誤 tab; re-approving resets the count. Reports unconfirmed for `STALE_MONTHS` drop out of the feed; the app fades them after `AGING_MONTHS`.

A daily cron deletes old votes and bans, clears source hashes after 30 days and deletes rejected reports after 90 days. The privacy page (`scripts/privacy.ts`) describes all of this; change it with the code.

## Local development

```sh
cd community
bun install
cp .dev.vars.example .dev.vars        # Turnstile test keys, localhost origins, admin bypass
bun run db:migrate:local
bun run dev                           # http://localhost:8787, dashboard at /admin
```

Run the app against it with `VITE_COMMUNITY_API=http://localhost:8787 bun run dev` from the repo root (dev builds use Turnstile's always-pass test site key). `bun test` runs the Worker against an in-memory SQLite stand-in for D1 (`test/d1.ts`).

## Deployment

Done once (December 2026): the D1 database `community` (its ID is in `wrangler.toml`), a Turnstile widget for `garbage.yukai.dev`, and a Cloudflare Access application on `api.garbage.yukai.dev/admin` that allows only the owner's email (its AUD tag and the team domain are in `wrangler.toml`; if either is empty, `/admin` answers 403 to everyone).

`.github/workflows/community-api.yml` applies migrations and deploys on pushes to `main`, using these repository settings:

- Secrets `CLOUDFLARE_API_TOKEN` (a user token limited to Workers Scripts and D1 edit on the account, Workers Routes and DNS edit on yukai.dev) and `CLOUDFLARE_ACCOUNT_ID`.
- Secrets `COMMUNITY_TURNSTILE_SECRET` and `COMMUNITY_HASH_SECRET`, uploaded to the Worker with every deploy (`--secrets-file`). Changing `HASH_SECRET` only resets today's rate limits and bans.
- Variable `VITE_TURNSTILE_SITE_KEY` (public), read by the site's build; reporting is hidden in builds without it.

The custom domain `api.garbage.yukai.dev` is created by the first deploy.

## Schema changes

Add a numbered file under `migrations/`; CI applies it before deploying. Never edit an applied migration.
