# Taiwan Garbage Truck Map

[garbage.yukai.dev](https://garbage.yukai.dev) · [MCP](https://mcp.garbage.yukai.dev) · [繁體中文](README.md)

Map of garbage and recycling truck stops, routes, and arrival times in Taiwan. Covers all 22 cities and counties of Taiwan. For Ministry of Environment routes, the map omits stops without coordinates and shows approximate locations for geocoded addresses. Installable as a PWA with offline schedule support.

![Map of garbage truck stops in central Taipei](docs/screenshot.png)

## Features

- **Stops and time filters**: Filter stops by now, within 30 minutes, 1 hour, or 3 hours. Stops with no service today are dimmed.
- **Live GPS and routes**: New Taipei and Taichung show live truck positions from official GPS feeds. Other cities estimate truck positions from the timetable (shown dashed as timetable estimates). Selecting a stop shows the full route geometry and stops in order.
- **Search, favorites, and sharing**: Search by district, village, road, or route name (supports `?q=` links), bookmark frequent stops, and share direct links to a stop (`?point=…`).
- **Taipei extra layers**: Drop-off sites for household waste (including Wednesday/Sunday food-scrap points) and public street, MRT, and park trash bins (`?bins=1`).
- **Offline and static pages**: City data is cached for offline schedule lookups when added to a home screen. Plain HTML timetables are prerendered per city and district (e.g. [`/taipei/da-an/`](https://garbage.yukai.dev/taipei/da-an/)).
- **Other**: Dark mode, satellite imagery, and UI translations in Traditional Chinese, English, Japanese, and Korean, plus a visitor guide at [`/welcome/`](https://garbage.yukai.dev/welcome/).

## Supported Cities

| City | Data Source | Weekly Schedule | Live GPS |
| --- | --- | --- | --- |
| Taipei | [Taipei Open Data](https://data.taipei) | Off Wed & Sun | - |
| New Taipei | [New Taipei Open Data](https://data.ntpc.gov.tw) | Garbage / Recycling / Food scraps | Yes |
| Keelung | [Keelung Environmental Protection Bureau](https://green-cycle.klcg.gov.tw/) | Garbage / Recycling / Food scraps | - |
| Taoyuan | [Taoyuan Route Query System](https://route.tyoem.gov.tw/) | Garbage / Recycling / Food scraps | - |
| Hsinchu City | [Hsinchu City Environmental Protection Bureau](https://7966.hccg.gov.tw/) | Garbage / Recycling / Food scraps | - |
| Taichung | [Taichung Open Data](https://data.gov.tw/dataset/84004) (TGOS geocoded) | Garbage / Recycling | Yes |
| Tainan | [Tainan Open Data](https://data.tainan.gov.tw/DataSet/Detail/57aaa860-bb03-43c2-a797-73971d6cc73d) | Garbage / Recycling | - |
| Kaohsiung | [Kaohsiung Open Data](https://data.kcg.gov.tw) (TGOS geocoded) | Off Wed & Sun | - |
| Yilan | [Yilan EPB open data](https://data.gov.tw/dataset/128901) | Garbage / Recycling (same run) | - |
| Changhua | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Yunlin | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Hsinchu County | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Miaoli | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Nantou | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Chiayi City | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Chiayi County | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Pingtung | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Hualien | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Taitung | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Penghu | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Kinmen | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |
| Lienchiang (Matsu) | [MOENV National Route Query](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE) (TGOS geocoded) | Garbage / Recycling / Food scraps | - |

Data is refreshed weekly from city and Ministry of Environment open-data sources; the "About" dialog shows the last update date per city. Actual arrival times vary with traffic and collection load. To report bad stop data or request another city, [open an issue](https://github.com/Yukaii/taiwan-garbage-truck-map/issues).

## MCP Server

The read-only [MCP](https://modelcontextprotocol.io) server provides stops and schedules for all 22 cities and counties of Taiwan. Live GPS covers New Taipei and Taichung. Taipei also has household waste drop-off sites and street bins. No API key is required.

```json
{
  "mcpServers": {
    "taiwan-garbage-truck-map": {
      "url": "https://mcp.garbage.yukai.dev/mcp"
    }
  }
}
```

Tools: `list_cities`, `find_nearby_points`, `search_points`, `get_schedule`, `get_live_trucks`, `find_dropoff_sites`, `find_street_bins`. See [`mcp/README.md`](mcp/README.md) and [`/llms.txt`](https://garbage.yukai.dev/llms.txt) for details.

## Development

Built with React 19, Vite, MapLibre GL, Tailwind CSS, and Bun.

```bash
git fetch origin data:data   # fetch the data branch (first time)
bun install
bun run dump-data            # export city data into public/
bun run dev                  # start Vite dev server
```

Other scripts:

```bash
bun run typecheck   # TypeScript typecheck
bun run lint        # Biome lint
bun run test        # bun test
bun run build       # production build (includes static schedules and sitemap)
```

### Architecture

- The web app is hosted on GitHub Pages (`garbage.yukai.dev`).
- A weekly GitHub Actions workflow runs `scripts/data/update.ts` to fetch, validate, and commit city datasets to the `data` branch; road geometries are precomputed weekly with Valhalla.
- [`mcp/`](mcp/) is deployed separately on Vercel, sharing the city adapters in `src/cities` and proxying New Taipei and Taichung live GPS feeds at `/live/<city>` (30 s cache).

See [`AGENTS.md`](AGENTS.md) and [`docs/`](docs/) for contributor guidelines and instructions on adding new cities.

## Credits & License

- Built and maintained by [Yukaii](https://github.com/Yukaii), with contributions from [PastLeo](https://github.com/pastleo).
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, tiles by [CARTO](https://carto.com/attributions), rendered with [MapLibre GL](https://maplibre.org).
- Collection routes and schedules belong to the respective city governments and the [Environmental Management Administration, MOENV](https://www.moenv.gov.tw/), used under government open-data licenses.
- Code is licensed under the [MIT License](LICENSE).
