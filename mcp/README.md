# Taiwan Garbage Truck Map — MCP Server

Read-only [Model Context Protocol](https://modelcontextprotocol.io) server for the garbage-truck dataset powering [garbage.yukai.dev](https://garbage.yukai.dev). Built on `mcp-handler` 2.x and `@modelcontextprotocol/server` 2.x, exposing a single stateless Streamable HTTP endpoint supporting MCP protocol versions `2025-11-25`, `2025-06-18`, and `2025-03-26`.

The server covers schedules in all 22 cities and counties of Taiwan. Live GPS is available only in New Taipei and Taichung. Taipei also has household waste drop-off sites and public street bins. For Ministry of Environment routes, the server omits stops without coordinates and returns approximate positions for geocoded addresses.

The server reuses the web app's city adapters (`../src/cities`), keeping field mappings identical across the site and MCP responses. Data is fetched from the published JSON files (`DATA_BASE_URL`, defaulting to `https://garbage.yukai.dev`) and cached in memory for one hour per warm instance. Cities load lazily on demand (Taichung's compacted dataset is ~8 MB raw / ~0.64 MB gzipped).

## Tools

| Tool | Purpose |
|---|---|
| `list_cities` | List supported cities and counties, their IDs, and geographic bounds |
| `find_nearby_points` | Find stops within 50–2,000 m of a coordinate, sorted nearest first |
| `search_points` | Search stops in a city by district, village, road, or route keyword (`台`/`臺` normalized) |
| `get_schedule` | Retrieve a stop along with stops on its route in order (paginated via `limit`/`offset`, centered on the target stop by default), with a map link for the stop |
| `get_live_trucks` | Live truck positions for New Taipei or Taichung, optionally nearest a coordinate |
| `find_dropoff_sites` | Taipei sanitation-team sites where residents bring their own household waste (限時收受點, Wed/Sun food-scrap points): weekly hours, open now, what each takes |
| `find_street_bins` | Public trash cans (Taipei's pedestrian street bins and MRT/park venues) within 50–2,000 m of a coordinate, nearest first |

All tools are annotated read-only and return `structuredContent` alongside a compact plain-text summary. All times are in `Asia/Taipei`.

Each stop includes a weekly `schedule` (`collectionType` → ISO weekdays, `1`=Mon … `7`=Sun) and a `servesToday` boolean computed in Taiwan time. **New Taipei**, **Keelung**, **Taoyuan**, **Hsinchu City**, **Taichung**, **Tainan**, **Yilan** and the HWMS counties (**Changhua**, **Yunlin** and eleven more) carry per-stop weekday schedules from published government data; **Taipei** and **Kaohsiung** apply the citywide rule (no collection on Wednesday or Sunday). Unlike the web app's default "today only" view for Taichung, the MCP server loads adapters in `allDays` mode so agents can answer questions about any day of the week.

## Live truck positions (`/live/<city>`)

The same Vercel project serves `GET /live/new-taipei` and `GET /live/taichung` (`live.ts`, bundled to `dist/live.js` and re-exported by the committed `api/live.js`). It fetches the city's open-data GPS feed (`src/live/feeds.ts`, shared with the web app so the join keys can't drift), keeps trucks that reported in the last 10 minutes, and answers with `Cache-Control: s-maxage=30, stale-while-revalidate=30` and `Access-Control-Allow-Origin: *`. The CDN therefore asks each city about twice a minute however many people have the map open. New Taipei's feed can't be called from browsers (CORS allows only `data.ntpc.gov.tw`, and its firewall rejects foreign `Origin` headers), which is why a proxy exists at all. Upstream failures return a 502 cached for 10 s; the map then falls back to timetable estimates.

Kaohsiung also publishes a feed (`openapi.kcg.gov.tw/Api/Service/Get/aaf4ce4b-4ca8-43de-bfaf-6dc97e89cac0`, every minute), but it only answers Taiwan IP addresses, so it needs a proxy hosted in Taiwan (e.g. Cloud Run in `asia-east1`) before it can be added to `LIVE_CITIES`.

## Development

```bash
cd mcp
bun install
bun test            # query logic + adapter schedule tests
bun run typecheck
bun dev.ts          # http://localhost:3939/api/mcp and /live/<city>
```

Test interactively with MCP Inspector:
```bash
npx @modelcontextprotocol/inspector
```
Then connect to `http://localhost:3939/api/mcp`.

## Deployment (Vercel)

This directory is deployed as a standalone Vercel project (`taipei-trash-mcp`), separate from the GitHub Pages web app. The serverless function is bundled with esbuild at build time (`bun run build` → `dist/handler.js`, re-exported by the committed `api/mcp.js`, which must exist in Git because Vercel validates `functions` before building) so that extensionless TypeScript imports in `../src/cities` resolve cleanly in Node ESM. Pushes to `main` deploy production through Vercel's Git integration; the ignore step (`scripts/should-build.mjs`) skips builds when nothing the server uses changed. It checks GitHub's compare API rather than `git diff`, since the build has no `.git`, and builds whenever it can't tell. The `data` branch disables Vercel deployments with its own `mcp/vercel.json`. Manual fallback: `vercel deploy --prod` from the repo root.

To deploy from the **repository root** (`.vercelignore` keeps the upload minimal):

1. Import the repository in Vercel and set **Root Directory** to `mcp`.
2. Leave **Include source files outside of the Root Directory** enabled (default) so the build can import `../src/cities`.
3. Add the custom domain (`vercel api /v10/projects/<id>/domains -X POST -F name=mcp.garbage.yukai.dev`) and configure the `CNAME` and `_vercel` `TXT` records at your DNS provider.
4. Optional environment variables: `DATA_BASE_URL`, `MCP_ALLOWED_ORIGINS` (comma-separated allowlist for browser clients), `GA_MCP_MEASUREMENT_ID`, `GA_MCP_API_SECRET` and `GA_MCP_ID_SECRET` (usage statistics, see below).
5. Rate limiting is enforced via a Vercel Firewall rule (`mcp-rate-limit`: 60 requests/min per IP on `/api/mcp` and `/mcp`).

Production endpoint: **https://mcp.garbage.yukai.dev/mcp** (also accessible at `/api/mcp`; fallback `https://taipei-trash-mcp.vercel.app`). For stdio-only clients, use `npx mcp-remote https://mcp.garbage.yukai.dev/mcp`.

## Usage statistics

The server records how it is used: one anonymous event per `tools/call` and per `initialize`, in a GA4 property used for nothing else. `src/usage.ts` watches requests from around the MCP handler, because the SDK answers unknown tools and invalid arguments without calling a tool's code. Sending happens after the response (`waitUntil`, 2 s timeout), and failures are dropped.

| Field | In | Values |
|---|---|---|
| `tool` | calls | one of the seven tool names, or `unknown` |
| `city` | calls | a city ID, or `unknown` (e.g. a nearby search with no results or outside coverage) |
| `outcome` | calls | `ok`, `empty` (no results) or `error` (invalid arguments, unknown tool, upstream failure) |
| `result_count` | calls | rows returned |
| `duration_ms` | calls | time until the response was complete |
| `client` | both | `claude`, `chatgpt`, `gemini`, `copilot`, `perplexity`, `cursor`, `vscode`, `windsurf`, `inspector`, `scanner`, `mcp-remote`, `library` (bare HTTP client), `browser`, or `unknown` |
| `client_name` | both | the name the client gives itself (`clientInfo`, else the User-Agent's product name), lowercased, without numbers or IDs, at most 40 characters |
| `client_version` | both | `x.y.z` from `clientInfo`, when sent |
| `server_version` | both | this server's version |

**Never collected**: coordinates, search text, point IDs, IP addresses, full User-Agents, error messages, or anything that follows a caller across days.

**Users**: each event's client ID is a daily pseudonym, `visitorId()`: an HMAC of the Taipei date, the caller's IP and User-Agent under `GA_MCP_ID_SECRET`, cut to 20 bits, plus the day number (`3fa2c.20800`). So GA's users are distinct callers per day and a session is one caller's day. Callers behind one NAT with the same client count once, and the 20 bits make rare collisions (a few hundred callers a day almost never share an ID). The ID can't be turned back into an address, since each one matches thousands, and it changes at Taipei midnight, so don't read "returning users". Data before 2026-12-11 has one fixed client ID (`mcp.server`), so its user counts mean nothing; count events. Fields are checked against the allowlist in `FIELDS`; tests cover it.

Clients identify themselves, so `client` is a claim, not proof. Most tool calls carry only a User-Agent, since the transport is stateless and `clientInfo` is sent with `initialize`. New clients show up as `client = unknown` with their `client_name`; add a pattern to `NAMED_CLIENTS` once you know what they send.

Recording is off unless both variables are set, and always off on Vercel previews:

- `GA_MCP_MEASUREMENT_ID`: the `G-…` ID of the MCP property's web stream. **Don't use the website's**: these events would add to its user counts.
- `GA_MCP_API_SECRET`: a Measurement Protocol API secret of that stream (Sensitive in Vercel).
- `GA_MCP_ID_SECRET`: the key for client IDs, any long random string (`openssl rand -base64 32`; Sensitive in Vercel). Optional: without it every event shares the fixed `mcp.server` ID again. Changing it changes every ID, which only matters mid-day.

Register the fields once in the property (Admin → Custom definitions, event scope) **before** turning recording on, since GA doesn't backfill them: `tool`, `city`, `outcome`, `client`, `client_name`, `client_version`, `server_version` as dimensions; `result_count` (standard) and `duration_ms` (milliseconds) as metrics.

Calls, results and average response time per tool and outcome, for the last 7 days (`$TOKEN` needs the `analytics.readonly` scope):

```bash
curl -s "https://analyticsdata.googleapis.com/v1beta/properties/$MCP_PROPERTY_ID:runReport" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{
    "dateRanges": [{"startDate": "7daysAgo", "endDate": "yesterday"}],
    "dimensions": [{"name": "customEvent:tool"}, {"name": "customEvent:outcome"}],
    "metrics": [{"name": "eventCount"}, {"name": "customEvent:result_count"}, {"name": "averageCustomEvent:duration_ms"}],
    "dimensionFilter": {"filter": {"fieldName": "eventName", "stringFilter": {"value": "mcp_tool_call"}}}
  }'
```

Swap the dimensions for `date`, `customEvent:city` or `customEvent:client` + `customEvent:client_name` as needed. Today's numbers can lag by a day or two.

### Links to the map

Links to the site carry `utm_source=mcp&utm_medium=referral&utm_campaign=<tool>` (`src/links.ts`), so visits from an agent's answer appear in the **website's** GA property under session source `mcp`. `find_street_bins` and `find_dropoff_sites` link each row; `get_schedule` links its target stop only, and the stop lists have no links, to keep responses small.

## Discovery Endpoints

- `/mcp/server-card` — [MCP Server Card](https://github.com/modelcontextprotocol/experimental-ext-server-card) (SEP-2127), served as `application/mcp-server-card+json` from `public/server-card.json`.
- `/.well-known/ai-catalog.json` — [AI Catalog](https://github.com/Agent-Card/ai-catalog) entry pointing to the Server Card (also hosted on `https://garbage.yukai.dev`).
- `/llms.txt` — plain-text guide for LLMs.

## Directory Listings

- `server.json` — the [official MCP Registry](https://registry.modelcontextprotocol.io) manifest for this remote-only server. It mirrors `public/server-card.json` (same `name`, `version`, `title`, `description`, repository and remote URL) so the two never disagree.
- Publish it with the official CLI (namespace `dev.yukai/*` requires DNS or HTTP verification of `yukai.dev` — GitHub OAuth only grants `io.github.*/*`):

  ```bash
  mcp-publisher validate server.json
  mcp-publisher login dns --domain yukai.dev --private-key "$PRIVATE_KEY"
  mcp-publisher publish server.json
  ```

- Step-by-step submission notes for the official registry, Smithery, Glama, PulseMCP, mcp.so and awesome-remote-mcp-servers (including the copy to paste and the manual account/DNS steps) live in [`docs/mcp-directory-submission.md`](../docs/mcp-directory-submission.md).

## Security Notes

- **No authentication**: all underlying data is public government open data and every tool is strictly read-only.
- **Origin check**: requests carrying an `Origin` header are rejected with `403` unless the origin is listed in `MCP_ALLOWED_ORIGINS`, per the MCP transport specification. Native and server-side clients do not send an `Origin` header.
