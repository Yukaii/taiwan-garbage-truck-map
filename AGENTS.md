# Taipei Trash Collection Map

Static React + Vite + MapLibre PWA showing garbage-truck collection points for all 22 Taiwan cities and counties (see Cities below). Hosted on **GitHub Pages** at https://garbage.yukai.dev (see `.github/workflows/deploy.yml`). Data lives on the orphan `data` branch (city files, `meta.json`, `geocode/` caches, `migrations/` ID maps); `main` holds code only. `bun run dump-data` copies what the site needs into `public/` at build time.

## Commands

- `bun install` — install (lockfile is `bun.lock`; CI should use `--frozen-lockfile`)
- `bun run dev` — Vite dev server
- `bun run typecheck` — `tsc --noEmit` over `src/` and `vite.config.ts`
- `bun run lint` — Biome (lint only; formatter off). Bug-class rules are errors, a11y and `any` are warnings to burn down
- `bun run test` — `bun test` over `src/` and `scripts/` (the MCP has its own in `mcp/`)
- `COMPILER_REPORT=1 bun run build` — also lists which components/hooks React Compiler compiled or skipped
- `bun run build` — Vite production build, then `scripts/prerender.ts` writes static city/district schedules and a dated sitemap into `dist/` (requires `bun run dump-data` first)
- `bun run holiday set|check` — record a city's holiday collection change, or list what still needs confirming (see Holiday collection)
- `bun run perf` — measure initial bundle sizes and mobile Lighthouse Web Vitals (`scripts/perf/measure.ts`, run in `.github/workflows/perf.yml`; history tracked in `data:perf/history.json`)

## Data pipeline

`.github/workflows/update-data.yml` runs weekly: one matrix job per city runs `scripts/data/update.ts <city>` (`bun run update-data <city>` locally), which fetches every page, joins Taichung/Kaohsiung addresses to the geocode caches on the data branch (`geocode/<city>.json`), and refuses to write if validation fails (record floor, >20% shrink vs. the published file, coordinates outside Taiwan or the city's registered `bounds`, bad times). A publish job commits the cities that passed, plus `meta.json` (per-city `updatedAt`/`checkedAt`, via `scripts/data/record-meta.ts`), to the `data` branch and dispatches `deploy.yml` only when data files changed. Any failure opens or comments on a `data-pipeline` issue; the next clean run closes it. `data.kcg.gov.tw` only answers Taiwan networks (GitHub runners and Vercel US/HK can't connect), and neither do `soa.tainan.gov.tw` and (since Dec 2026) `newdatacenter.taichung.gov.tw`, so the `download-taiwan` job runs on a self-hosted runner labelled `taiwan` (an Orange Pi) and only downloads the raw files (one artifact per city); the GitHub-hosted Kaohsiung and Taichung jobs read them via `KAOHSIUNG_SOURCE_URL`/`TAICHUNG_SOURCE_URL`/`TAINAN_SOURCE_URL=file://…`. Locally the portal is fetched directly. The repo requires approval for workflow runs from outside contributors, since a public repo's self-hosted runner could otherwise run fork PR code. Data-branch files keep upstream shapes; at deploy `scripts/data/publish.ts` compacts them (Taichung: one row per truck visit with compact weekday strings, ~47 → 8 MB), and the adapters accept both shapes, so change them together. `dump-data` also copies the Valhalla route geometries from the data branch to `public/routes/`, minified by `scripts/data/export-routes.ts` (108 → 31 MB); the app fetches them same-origin, and `build-routes-valhalla.yml` dispatches a deploy after rebuilding them. `dump-data` writes `public/data-meta.json` for the site's "資料更新於" label.

## Point IDs

Point IDs are stored by users (starred stops, `?point=` links), so they must stay stable across data refreshes: build them with `stablePointId()` (`src/cities/pointId.ts`) from identifying fields, never from row numbers or ranks (portals renumber every import). `pointId.test.ts` freezes the hash; don't update that snapshot. IDs saved before Nov 2026 are upgraded once on load by `src/utils/legacyPointIds.ts` using `point-ids-v1-*.json` maps stored on the data branch under `migrations/` and copied to `public/migrations/` by `dump-data` (generated once by `scripts/generate-id-migrations.ts`; don't regenerate).

## Street trash bins

A separate map layer for Taipei's pedestrian bins ([data.gov.tw/dataset/121355](https://data.gov.tw/dataset/121355)); other cities: issue #52.

- **Data**: refreshed like a city: `taipei-bins` in `scripts/data/sources.ts` (parsing in `scripts/data/streetBins.ts`: Big5 CSVs, repairs swapped lng/lat and stray parentheses; validation skips the HHMM check via `hasTimes: false`) writes `taipei-street-bins.json` to the data branch, and `dump-data` copies it to `public/`. `kind: "street"` rows are exact kerbside bins (violet dots); `kind: "venue"` rows are MRT stations/parks with a count and approximate position (violet rings).
- **App**: off by default; the choice is saved in `localStorage['layers.streetBins']`, and `?bins=1` turns it on for one visit without saving (toggling drops the param). `src/hooks/useStreetBins.ts` fetches the file only when Taipei is in view and the layer is on, or to count bins for the one-time discovery callout (first-time visitors at zoom ≥ 14). `layers.streetBins.guided` retires all first-time guidance (discovery offer, bin-card tip, re-enable callout) once the toggle or the offer is used. Map glyphs for trucks and bins share the single missing-image resolver in `src/utils/mapIcons.ts`.
- **SEO**: `scripts/prerender.ts` writes `/bins/`, `/bins/taipei/` and `/bins/taipei/<district-slug>/` (skipped if the file isn't published), cross-linked from the Taipei schedule pages, the static and app footers and the homepage `<noscript>`; `/welcome/` has a multilingual "where are the trash cans" section. Map links from these pages use `?bins=1`.
- **MCP**: `find_street_bins` (`mcp/src/bins.ts`) imports `src/utils/streetBins.ts`, which must stay dependency-free.

## Drop-off points

Taipei's sanitation-team sites where residents bring their own household waste (限時收受點, often under an overpass, many open until 23:00) and the Wednesday/Sunday food-scrap points: the answer when the truck has passed, and on Wednesday/Sunday, when Taipei's trucks don't run. No other city publishes a usable dataset (they list 清潔隊 office addresses, which don't take walk-in waste; don't add those as drop-off points).

- **Data**: `taipei-dropoff` in `scripts/data/sources.ts` (`scripts/data/dropoff.ts`: [132357](https://data.gov.tw/dataset/132357) is Big5, [137767](https://data.gov.tw/dataset/137767) UTF-8 with a BOM; headers are checked) writes `taipei-dropoff.json` (upstream rows plus `kind`) to the data branch; `dump-data` copies it to `public/`. Hours and restrictions are free text, read at load time by `parseOpeningHours`/`parseAccepts` in `src/utils/dropoff.ts` (dependency-free; the MCP imports it). Its tests hold every real note; a note it can't place gives `hours: null` and the raw note is shown, never a guess. The refresh notes any site whose hours weren't understood.
- **App**: on by default in Taipei (`localStorage['layers.dropoff']`, `?dropoff=1` forces it on for one visit); blue tiles, solid while open and outlined while closed (redrawn with the minute clock); `DropoffCard.tsx` shows open-now, weekly hours, what it takes, the note verbatim and a call-ahead hint (holidays and typhoons aren't in the data). `useDropoffSites` fetches only when Taipei is in view and the layer is on.
- **SEO**: `/dropoff/taipei/` (one page: tables per kind, FAQ), linked from the Taipei schedule pages and the homepage `<noscript>`.
- **MCP**: `find_dropoff_sites` (`mcp/src/dropoff.ts`), with `openNow` and `accepts` filters.

## Holiday collection

`src/holidays/holidays.json` holds what differs from the weekly schedule on public holidays (and typhoon days), read from each city's announcement by hand. A city listed under an event has announced its plan (`changes: []` = as usual); one that isn't listed shows as "尚未確認" on the event's `days`. Never record "normal" without an announcement for that year. In counties where each township office runs its own trucks, `confirmed` maps the townships that announced to their notices and the rest stay unconfirmed (`--only`; the notices are on the offices' own sites, often as images).

- **Updating**: the "Update holiday collection" workflow (a form on GitHub, one city per run: validates, commits to `main`, deploys) or `bun run holiday set`. For a typhoon, give a new event ID and name. `holiday-reminder.yml` runs daily and keeps one `holiday-data` issue open with the cities still unconfirmed for holidays in the next 21 days, plus likely notices found on the bureaus' home pages; it also says when the next year's holidays need adding.
- **Statuses**: `off`, `replaced` (regular stops not served; Taichung's 定時定點) and `partial` (the data can't tell which stops, so the timetable stays and only the note shows).
- **Readers**: `src/holidays/holidays.ts` (dependency-free; the MCP imports it). `getPointStatus`/`isServedToday` and `nextCollectionDay` apply closures, so use them rather than `servesOn` for "today" (`TaipeiClock` carries the date). The file is bundled and also published as `/holidays.json`, which the app and the MCP fetch for newer data. `HolidayNotice.tsx` has the stop-card note and the map banner (today and tomorrow); notes stay Chinese.
- **SEO**: `scripts/holidayPage.ts` writes `/holiday/` (holidays in the next 60 days) and the section on city and district pages (next 21 days); the "today" script swaps in the change by date.

## Community reports

What visitors add that the open data lacks: per-stop recycling rules (paper and containers together? bags allowed?) with a note, and fixed places that take recycling (recycling businesses, community stations, shop take-back). Never an individual's daily whereabouts (cart collectors): the form says so and review enforces it.

- **Backend**: `community/`, a Cloudflare Worker (`api.garbage.yukai.dev`) with D1, deployed by `.github/workflows/community-api.yml`; the only server-side store the site has. Setup, routes and the trust model are in `community/README.md`. Submissions need Turnstile and are rate-limited by a daily keyed hash of IP + User-Agent (never the IP); everything is reviewed by hand at `/admin`, behind Cloudflare Access, before it is published. Visitors vote "still true"/"it's changed"; three disputes send a report back to review, and reports unconfirmed for 18 months drop out.
- **Shared schema**: `src/community/schema.ts` (dependency-free) holds the fields, limits and `validateReport`, used by both the form and the Worker. `COMMUNITY_CITIES` duplicates the registry (a test compares them), so add new cities there too.
- **App**: `useCommunity` fetches approved reports per loaded city (the request names only the city). Stop notes show in the stop card (`StopNotes`), places as emerald dots with `PlaceCard`. "補充站點資訊" on the stop card and "回報其他回收點" in the menu (which asks the visitor to centre the place under a cross, `REPORT_PLACE_EVENT`) open `ReportDialog`. Structured answers use the i18n messages; free text is shown as written, with on-device translation where the browser has the Translator API (`src/community/translate.ts`), never a server-side machine translation. Builds without `VITE_TURNSTILE_SITE_KEY` hide reporting (dev uses Turnstile's test key); `VITE_COMMUNITY_API` points the app at a local Worker.
- **Privacy**: analytics events carry only the report kind, city and languages, never the content, stop ID or position. Changes to what the Worker stores or how long must update `/privacy/`'s community section.

## MCP server

`mcp/` is a separate Vercel project (Root Directory `mcp`) exposing the data as a read-only MCP server; the web app itself stays on GitHub Pages. It imports the adapters from `src/cities`, so keep adapter changes compatible with both (`setDataBaseUrl` in `BaseAdapter.ts` resolves their root-relative URLs outside the browser; `fetchData({ allDays: true })` skips Taichung's today-only filter). Weekly schedules live in the optional `schedule` field; New Taipei's and Taichung's come from the compact `*Days` fields that `scripts/data/publish.ts` writes into the published JSON; Taipei and Kaohsiung carry the citywide Wed/Sun-off rule. Live at https://mcp.garbage.yukai.dev/mcp. Deploys through Vercel's Git integration: pushes to `main` deploy production and PRs get previews, but the ignore step (`mcp/scripts/should-build.mjs`, which asks GitHub's compare API what changed because the build has no `.git`) skips the build unless `mcp/`, `src/cities`, `src/live`, `src/types.ts`, `src/utils/taipeiTime.ts`, `src/utils/streetBins.ts`, `src/utils/dropoff.ts` or `.vercelignore` changed. It also serves the live-truck proxy (`/live/<city>`, see below). Anything new the MCP imports from `src/` must be added to its `RELEVANT` list, to the root `.vercelignore` allowlist and to `mcp-ci.yml`'s paths. The `data` branch carries `mcp/vercel.json` with `git.deploymentEnabled: false` so its pushes don't trigger (failing) MCP builds. See `mcp/README.md`.

Usage statistics (`mcp/src/usage.ts`): one event per `tools/call`/`initialize`, sent to a GA4 property separate from the website's, off unless `GA_MCP_MEASUREMENT_ID` and `GA_MCP_API_SECRET` are set. Events hold only the allowlisted fields; never add coordinates, search text, point IDs, IPs or error text. The client ID is a daily keyed hash of IP + User-Agent (`visitorId`, `GA_MCP_ID_SECRET`), cut to 20 bits; keep it daily and truncated, and update the privacy page if it changes. A new tool needs an entry in `TOOL_RESULT_KEYS` (a test compares it with the registered tools). Build links to the site with `mapLink`/`stopLink` (`mcp/src/links.ts`), which add `utm_source=mcp`; don't add links to the stop-list rows (response size).

## Live truck positions

New Taipei and Taichung publish live GPS for their trucks; `src/live/feeds.ts` holds the upstream URLs, parsers (drop positions older than 10 minutes) and the join key. The web app can't call New Taipei's feed itself (CORS and a firewall that rejects foreign `Origin`), so `mcp/live.ts` proxies both at `https://mcp.garbage.yukai.dev/live/<city>` with a 30 s CDN cache; the MCP's `get_live_trucks` tool uses the same fetch. Stops carry `vehicleKey` (New Taipei `lineid`, Taichung plate via `normalizePlate`), set by the adapters; `src/live/join.ts` matches trucks to routes and works out which stop a truck is at. `useLiveTrucks` polls every 30 s while the page is visible (`VITE_LIVE_API` overrides the proxy URL for local dev: `bun mcp/dev.ts`). Every other city, and any route whose truck isn't reporting, gets the timetable estimate (`src/live/estimate.ts`), which is always drawn hollow/dashed and labelled 班表預估, never as live. Kaohsiung's feed answers Taiwan IPs only, so it waits for a Taiwan-hosted proxy; Taipei, Changhua and Yunlin publish none. The homepage `<head>` (`index.html`) names the live-GPS cities for the "垃圾車動態" searches that land there; `prerender.test.ts` checks it against `LIVE_CITIES`, so update both together.

## Agent discovery metadata

Keep these in sync when tools, cities, data fields or URLs change:

- `public/llms.txt` (site guide + data-file schemas) and `mcp/public/llms.txt` (MCP guide).
- Static schedules live at `/<city>/` and `/<city>/<district-slug>/` (e.g. `/taipei/da-an/`), and the live-GPS vs. timetable-estimate overview lives at `/live/`. Keep stable ASCII district URLs in `src/cities/districts.ts` (search also reads its district names); missing mappings fail the build. City indexes link to full district tables; repeated weekday/type rows are aggregated. Each page opens with "今天有垃圾車嗎" and "資源回收車時間" sections (`scripts/collectionDays.ts`), worked out from the stops' schedules per location: static text and a weekday table that are always true, plus an inline script that picks today's answer by Taiwan time (UTC+8). Adapters whose weekdays come from a citywide rule set `citywideSchedule` (Taipei, Kaohsiung) so the pages say so. The homepage's `<noscript>` links expose the indexes. PWA navigation fallback excludes these static paths. `dist/sitemap.xml` is generated after Vite; do not edit a source sitemap. Each URL's `<lastmod>` is the later of `PAGES_UPDATED` (`scripts/prerender.ts`) and its data's `updatedAt` in `data-meta.json` (`PRIVACY_UPDATED` for `/privacy/`), never the build date; bump `PAGES_UPDATED` when a change alters what the static pages say.
- `mcp/server.json` (official MCP Registry manifest) and `mcp/public/server-card.json` (Server Card) must agree on `name`, `version` and `description`; the registry manifest mirrors the card and only adds `remotes`/`icons`/`_meta`. Directory submission steps are in `docs/mcp-directory-submission.md`.
- `public/.well-known/ai-catalog.json` → Server Card at `https://mcp.garbage.yukai.dev/mcp/server-card` (`mcp/public/server-card.json`, served with `application/mcp-server-card+json` by `mcp/vercel.json`). Card fields must agree with the `initialize` response (`serverInfo.name` is `dev.yukai/taiwan-garbage-truck-map`; the old ID `dev.yukai/taipei-trash` is deprecated in the MCP Registry; supported protocols are `2025-11-25`, `2025-06-18`, and `2025-03-26`). The current handler does not implement `server/discover`.
- `/welcome/` is a separate Vite entry (`welcome/index.html`, `src/welcome/`): a multilingual landing page. `scripts/prerender.ts` renders `WelcomeApp` to HTML (`react-dom/server`) for `/welcome/` and `/welcome/{zh-tw,en,ja,ko}/` with localized `<html lang>`, title, canonical, OG meta, `og:site_name`, `og:locale:alternate` and JSON-LD (the hreflang targets); the browser hydrates it, so `WelcomeApp`'s first render must not read browser-only state (theme and reduced motion are picked up after mount). `/welcome/` is the zh-TW x-default and never switches its content to the browser's language: Googlebot renders as en-US, and an in-place switch made it a duplicate of `/welcome/en/` that Google dropped. Visitors whose saved or browser language differs get a link to that `/welcome/<slug>/` page instead (`pageLocale`/`suggestedLocale`); a legacy `?lang=` link still switches, since its URL becomes `/welcome/<slug>/`. Its "what you'll see" demo (`ProductShowcase.tsx`) draws the stop card and route view with the app's own messages. Copy lives in `src/welcome/i18n.ts`; its city list is tested against the registry, so add new cities there too.
- The site's JSON-LD `SearchAction` targets `?q=`, which the app reads (see Visitor privacy); don't advertise URL parameters the app doesn't handle.
- GitHub Pages deploy passes `include-hidden-files: true` so `/.well-known/` ships (artifact action v4+ drops dotfiles by default).

## Languages

The map app and `/welcome/` share `src/i18n/locales.ts` (zh-TW, en, ja, ko). App copy lives in `src/i18n/messages/<locale>.ts`; `zh-TW.ts` is the source and defines the `Messages` type the others must match, so a missing key is a type error. Components read it with `useI18n()`; non-React helpers take the messages as a parameter (`sharePoint`, `truckSummary`). The app's language comes from `?lang=`, then the saved choice (`localStorage.locale`, also written by `/welcome/`'s switcher), then the browser, then zh-TW; crawlers always get zh-TW so search results stay Chinese. Stop data is translated at build time: `scripts/data/translate-stops.ts` (run by `dump-data`) writes `public/i18n/<city>.json` with English for locations, villages, districts and Taipei's route names, using Chunghwa Post's official road and district tables (`scripts/i18n/post-tables.json`, open data) plus address rules (`scripts/i18n/translateLocation.ts`: No./Aly./Ln./Sec., position words, provisional 臨 numbers as `No. N (temp.)`, measured offsets like 左前方2公尺) and Pinyin (`pinyin-pro`) for villages. Taipei's drop-off sites share `taipei.json`: their addresses and districts, plus 清潔隊 unit names in an optional `places` map (`translateUnit`: official road spelling when the name is a road, else Pinyin; 停車場 → Parking Lot). Anything not fully understood (landmarks, temples, descriptive route names) is left out and stays Chinese; there is no machine translation. en/ko show the English with the Chinese underneath (`useStopText`, `StopTextLine`); ja shows the Chinese in Japanese kanji forms (`src/i18n/jpKanji.ts`, generated from OpenCC by `scripts/i18n/generate-jp-kanji.ts`). Search matches the Chinese, English and kanji forms (see Search below). The footer's city-schedule links stay Chinese because those static pages are Chinese-only. Base-map labels follow the language via `src/utils/mapLabels.ts` (CARTO tiles carry `name:zh-Hant/en/ja/ko`); the satellite view draws Esri imagery under CARTO Dark Matter's label layers (`src/utils/satelliteStyle.ts`) so its labels follow the language too, falling back to Esri's fixed-language raster labels if CARTO's style can't be fetched. `src/cities/schedule.ts`'s `COLLECTION_TYPE_LABELS` and `weekdayLabel` stay Chinese for the MCP and prerendered pages.

## Search

`src/search/query.ts` reads the search box, mostly addresses people paste: it unifies 臺/台, full-width digits and 段 numerals, drops postal codes, turns a leading city and district (also short names like 中和) into filters, and, when nothing matches, broadens step by step (drop the house number, 弄, 巷, then words, then a wrong district) and reports what it searched instead. The cities a query names are loaded even when not in view (debounced, `searchCities` in `App.tsx`); Enter, the status pill's 顯示 and `?q=` links fit the map to the results and open the results list (`SearchResults.tsx`: a left panel on desktop, a bottom sheet on mobile laid out like the route view's, sorted soonest-first or by distance). While typing, `SearchSuggestions.tsx` (an ARIA combobox in `Navbar.tsx`) offers the districts, roads and lanes, villages and routes among the matches plus the soonest stops; `src/search/suggest.ts` builds them (road names come from the location text via `roadOf`). The index (each stop's Chinese, English and kanji text) is only built while the box has text, and is cached per point object (`searchEntryFor` in `App.tsx`); `fetchTrashCollectionPoints` (`src/api.ts`) keeps each city's points for the session (Taichung per weekday, failures retried), so panning across a city line doesn't re-parse the cities already shown. `query.test.ts` holds cases from real searches; the `search` analytics event carries a `search_results` bucket and `search_broadened` to measure it, never the text (see Visitor privacy). Taichung's map data is today's stops only, so on its days off a Taichung address finds nothing.

## Install and share

- **Install card** (`src/InstallPrompt.tsx`, detection in `src/utils/platform.ts` with UA tests): Android Chrome/Edge/Samsung gets the browser's own prompt; iOS Safari/Chrome/Edge (iPads too, which present as a Mac with touch) get Share → Add to Home Screen → Add steps and an "I've added it" button (iOS has no install event); in-app browsers (LINE, Facebook, Instagram, Threads…) get "open in browser" (LINE's `?openExternalBrowser=1`, Android `intent://`, else copy the link). Shown after the first interaction, hidden 7 days when dismissed. `pwa_launch` (with `platform`) is tracked once per session when opened from the home screen, which is how iOS installs show up.
- **Sharing the site**: the menu's 分享給親友 and a one-time card for visitors on their third session (`src/PromoteCard.tsx`; it waits while an install card could show, so home-screen users see it). Links carry `utm_source=share`; events are `share` with `content_type: 'site'`. Other links built from the current URL (shared stops, the install card's copy and open-in-browser links) go through `withoutUtm` (`src/utils/utm.ts`), so a visitor's campaign tags aren't passed on. `cleanUtmAfterAnalytics` also removes them from the address bar once gtag.js answers a `get` queued behind its `config`, using the unwrapped `History.prototype.replaceState` so GA doesn't count a page view; if gtag.js is blocked they stay. Components outside the lazy map show toasts through `showToast` (`src/utils/toast.ts`).

## Privacy policy

`/privacy/` (`scripts/privacy.ts`, written by `scripts/prerender.ts`) is one static page, Traditional Chinese first and English below (`#en`, which en/ja/ko links use via `privacyPath()`); it loads no analytics or ads and needs no JavaScript. It describes what the code actually does, so any change to GA events or parameters, URL parameters (GA records every `replaceState` URL as a page view), AdSense, storage keys, third-party hosts or the live proxy must update it and `PRIVACY_UPDATED` in the same PR. Linked from the app menu and footer, `/welcome/`'s footer, static page footers and the homepage `<noscript>`.

## Visitor privacy

GA4 enhanced measurement counts address changes as page views and records the address (and AdSense sees it), so the address never holds the visitor's position, search text or stop: `lat`, `lng`, `zoom`, `q` and `point` are incoming-only. The first script in `index.html`'s `<head>` (`#incoming-link`) hands them to the app in `window.__incomingLink` and strips them before gtag.js or AdSense loads (GA stays off if it fails); `src/utils/pageState.ts` keeps the view, search and pending shared stop in `sessionStorage` so a reload or back/forward restores them (a fresh visit starts fresh). Don't write state to the URL; put new state there only in links the visitor deliberately shares or copies (`generateShareUrl`; `withIncomingLink` for the install card). `utm_*`, click IDs and other parameters stay for GA's first page view. Analytics events carry no search text, coordinates, addresses or stop IDs (`searchEventParams` in `src/search/searchEvent.ts`; districts only when the whole query is one), and links whose URL holds a stop or place (directions, Google Calendar) spread `untrackedLink()` so gtag.js's outbound-click listener never sees their `link_url`.

## React Compiler

`vite.config.ts` runs React Compiler 1.0 (stable Babel build) over the app, so new code doesn't need `useMemo`/`useCallback`/`React.memo` for performance; existing ones stay (the compiler respects them) and can go when code is touched. Keep `@babel/core` on ^7: with Babel 8 the compiler (1.0) fails on ordinary destructuring defaults (`.github/dependabot.yml` ignores Babel major bumps; lift that when the compiler supports Babel 8). `@rolldown/plugin-babel` ^0.3 works with Babel 7 and is within plugin-react 6.3's peer range. Code the compiler can't analyze is left unmemoized, silently; check `COMPILER_REPORT=1 bun run build` after big component changes (currently 57 compiled, 2 skipped: `AdSense`, and `Map.tsx` because of the `try/catch` in `zoomIntoCluster`; keep `localStorage` try/catch in plain functions outside hooks, as `useStreetBins` does).

## Tooling conventions

Default to using Bun instead of Node.js for scripts and package management. The web app itself is built with **Vite** (not `Bun.serve()` HTML imports).

- Use `bun <file>` instead of `node <file>` or `ts-node <file>`
- Use `bun test` instead of `jest` or `vitest`
- Use `bun build <file.html|file.ts|file.css>` instead of `webpack` or `esbuild`
- Use `bun install` instead of `npm install` or `yarn install` or `pnpm install`
- Use `bun run <script>` instead of `npm run <script>` or `yarn run <script>` or `pnpm run <script>`
- Bun automatically loads .env, so don't use dotenv.

## APIs

- `Bun.serve()` supports WebSockets, HTTPS, and routes. Don't use `express`.
- `bun:sqlite` for SQLite. Don't use `better-sqlite3`.
- `Bun.redis` for Redis. Don't use `ioredis`.
- `Bun.sql` for Postgres. Don't use `pg` or `postgres.js`.
- `WebSocket` is built-in. Don't use `ws`.
- Prefer `Bun.file` over `node:fs`'s readFile/writeFile
- Bun.$`ls` instead of execa.

## Testing

Use `bun test` to run tests.

```ts#index.test.ts
import { test, expect } from "bun:test";

test("hello world", () => {
  expect(1).toBe(1);
});
```

## Cities

`src/cities/cityRegistry.ts` is the single source of truth. Each city is a `CityDataAdapter` subclass in `src/cities/adapters/` that declares `cityId`, `displayName`, `dataUrl`, `bounds` (north/south/east/west) and implements `fetchRawData()` / `mapToUnified()` returning `UnifiedTrashCollectionPoint` (`src/types.ts`). Viewport-based loading (`getCitiesInViewport` in `src/api.ts`) derives from registry bounds, so there is no per-city `if` to edit.

Current adapters: `taipei`, `new-taipei`, `keelung`, `taoyuan`, `hsinchu`, `taichung`, `tainan`, `kaohsiung`, `yilan`, and the HWMS counties (`src/cities/adapters/HwmsAdapter.ts`): `changhua`, `yunlin`, `hsinchu-county`, `miaoli`, `nantou`, `chiayi-city`, `chiayi-county`, `pingtung`, `hualien`, `taitung`, `penghu`, `kinmen`, `lienchiang` (the last eleven in `HwmsCountyAdapters.ts`).

### Adding a city

1. Create `src/cities/adapters/<City>Adapter.ts` extending `CityDataAdapter` (bounds can be derived from Taiwan.TopoJSON `topojson/counties.json`, https://github.com/jason2506/Taiwan.TopoJSON).
2. Export it from `src/cities/adapters/index.ts`.
3. Add the id to the `City` union and register it in `src/cities/cityRegistry.ts`.
4. Add the fetch step to `.github/workflows/update-data.yml` and the file to `scripts/dump-data.sh`.
   Add district slugs in `src/cities/districts.ts`, the city's names in `CITY_NAMES` (`src/search/query.ts`), a homepage `<noscript>` city link, and a PWA navigation fallback exclusion in `vite.config.ts` for the static schedules.
5. Verify: bounds on the map, data loads when the viewport intersects the city, multi-city loading, and the `MIN_DATA_LOAD_ZOOM` restriction.

More detail: `src/cities/README.md`, `docs/adding-new-city-data.md`, `docs/data-fetching-mechanism.md`, `docs/EXTENDING-ROUTES-TO-NEW-CITIES.md`.
