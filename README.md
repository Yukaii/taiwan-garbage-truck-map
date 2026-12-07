# 台灣垃圾車地圖 · Taiwan Garbage Truck Map

[![Live site](https://img.shields.io/badge/live-garbage.yukai.dev-111827)](https://garbage.yukai.dev)
[![MCP server](https://img.shields.io/badge/MCP-mcp.garbage.yukai.dev-111827)](https://mcp.garbage.yukai.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

即時查詢**台北市、新北市、基隆市、桃園市、新竹市、台中市、高雄市、彰化縣、雲林縣**的垃圾車與資源回收車停靠點、清運路線與預計抵達時間。支援手機主畫面安裝（PWA）與離線瀏覽，讓你不用再盲目追著垃圾車跑。

**Find out when the garbage truck reaches your street.** An interactive map of garbage and recycling truck stops, routes, and arrival times for Taipei, New Taipei, Keelung, Taoyuan, Hsinchu City, Taichung, Kaohsiung, Changhua, and Yunlin — built for mobile, installable as an app, and offline-ready.

**👉 [https://garbage.yukai.dev](https://garbage.yukai.dev)**

![Map of garbage truck stops in central Taipei](docs/screenshot.png)

## 功能特色 · Features

- **垃圾車即時位置 (Live truck GPS)** — 新北市與台中市直接顯示垃圾車的即時 GPS 位置，並標出目前停在哪一站；其他縣市依班表推估行駛位置，以虛線標示「班表預估」，不會冒充即時資料。
- **到站時間篩選 (Time filters)** — 依「現在」、「30 分鐘內」、「1 小時內」或「3 小時內」篩選，快速找出正在收運或即將抵達的班次；今天不收運的站點會自動變灰。
- **關鍵字搜尋與深層連結 (Search & deep links)** — 輸入行政區、里別、路名或路線名稱（例如 `大安區`）即可找站，搜尋結果可直接透過網址分享（`?q=大安區`）。
- **常用站點收藏與分享 (Favorites & sharing)** — 將常去的停靠點加入收藏，或一鍵複製專屬連結（`?point=…`）分享給家人與鄰居。
- **清運路線與行駛進度 (Truck routes)** — 檢視整條清運路線的沿途停靠點，支援道路軌跡顯示與預估行駛位置。
- **路邊垃圾桶 (Street trash bins)** — 開啟圖層即可查看台北市行人專用垃圾桶，以及捷運站、公園內的垃圾桶位置（`?bins=1`）。
- **多語系 (Multilingual)** — 支援繁體中文、English、日本語、한국어；站名與路名依中華郵政官方譯名轉成英文，[`/welcome/`](https://garbage.yukai.dev/welcome/) 提供給外國旅客的倒垃圾入門指南。
- **免 JavaScript 時刻表 (Static schedules)** — 每個縣市與行政區都有靜態時刻表頁面（例如 [`/taipei/da-an/`](https://garbage.yukai.dev/taipei/da-an/)），方便搜尋引擎與 AI 代理讀取。
- **深色模式與衛星地圖 (Dark mode & satellite view)** — 提供深淺色主題切換與高解析度衛星圖層。
- **安裝成 App・離線可用 (PWA & offline support)** — 加到手機主畫面即可全螢幕開啟，縣市站點資料會在背景自動快取與更新，沒網路也能查時刻表。

## 支援縣市 · Supported Cities

| 縣市 City | 資料來源 Source | 每週收運日 Weekly schedule | 即時 GPS Live |
|---|---|---|---|
| 台北市 Taipei | [台北市資料大平臺 (data.taipei)](https://data.taipei) | – | – |
| 新北市 New Taipei | [新北市政府資料開放平臺 (data.ntpc.gov.tw)](https://data.ntpc.gov.tw) | ✅ 一般垃圾 / 資源回收 / 廚餘 | ✅ |
| 基隆市 Keelung | [基隆市環境保護局・基隆垃圾車來了 (green-cycle.klcg.gov.tw)](https://green-cycle.klcg.gov.tw/) | ✅ 一般垃圾 / 資源回收 / 廚餘 | – |
| 桃園市 Taoyuan | [桃園市政府環境管理處・垃圾清運路線即時查詢系統 (route.tyoem.gov.tw)](https://route.tyoem.gov.tw/) | ✅ 一般垃圾 / 資源回收 / 廚餘 | – |
| 新竹市 Hsinchu City | [新竹市環境保護局・新竹市清運車便民查詢網 (7966.hccg.gov.tw)](https://7966.hccg.gov.tw/) | ✅ 一般垃圾 / 資源回收 / 廚餘 | – |
| 台中市 Taichung | [臺中市政府資料開放平臺](https://data.gov.tw/dataset/84004)（經 [TGOS](https://www.tgos.tw/) 地理編碼） | ✅ 一般垃圾 / 資源回收 | ✅ |
| 高雄市 Kaohsiung | [高雄市政府資料開放平臺 (data.kcg.gov.tw)](https://data.kcg.gov.tw)（經 [TGOS](https://www.tgos.tw/) 地理編碼） | – | – |
| 彰化縣 Changhua | [環境部環境管理署・全國垃圾車清運路線查詢網 (hwms.moenv.gov.tw)](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（經 [TGOS](https://www.tgos.tw/) 地理編碼） | ✅ 一般垃圾 / 資源回收 / 廚餘 | – |
| 雲林縣 Yunlin | [環境部環境管理署・全國垃圾車清運路線查詢網 (hwms.moenv.gov.tw)](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（經 [TGOS](https://www.tgos.tw/) 地理編碼） | ✅ 一般垃圾 / 資源回收 / 廚餘 | – |

系統每週會自動檢查各縣市政府與環境部最新公開資料，網站「關於本站」會顯示各縣市的資料更新日期。若發現站點資訊有誤，或希望支援其他縣市，歡迎[建立 Issue 回報](https://github.com/Yukaii/taiwan-garbage-truck-map/issues)。

> 💡 **提醒**：表定抵達時間皆來自各縣市政府開放資料，實際到站時間可能因路況、天候或當日清運量而有幾分鐘誤差，建議提早前往等候。

## AI 助理整合 · MCP Server

本站同時提供免金鑰、唯讀的 [Model Context Protocol (MCP)](https://modelcontextprotocol.io) 伺服器，讓 AI 助理能直接查詢附近的垃圾車停靠點與時刻表：

```json
{
  "mcpServers": {
    "taiwan-garbage-truck-map": {
      "url": "https://mcp.garbage.yukai.dev/mcp"
    }
  }
}
```

連接後即可直接詢問 AI（例如：「*25.033, 121.543 附近什麼時候有垃圾車？*」、「*幫我查大安區安和路的垃圾車時間*」或「*板橋車站附近的垃圾車現在開到哪了？*」）。

- **可用工具 (Tools)**：`list_cities`、`find_nearby_points`、`search_points`、`get_schedule`、`get_live_trucks`（新北、台中即時位置）、`find_street_bins`（台北路邊垃圾桶）
- **詳細說明**：請參考 [`mcp/README.md`](mcp/README.md) 與網站的 [`/llms.txt`](https://garbage.yukai.dev/llms.txt)

## 開發指南 · Development

本專案採用 React 19、Vite、MapLibre GL、Tailwind CSS 與 Bun 建置。

```bash
bun install
bun run dev         # 啟動 Vite 開發伺服器
bun run typecheck   # 執行 TypeScript 型別檢查 (tsc --noEmit)
bun run lint        # Biome lint
bun run test        # bun test
bun run dump-data   # 從 data 分支匯出站點資料到 public/
bun run build       # 建置正式版至 dist/（含靜態時刻表頁與 sitemap）
```

`public/*.json` 中的清運站點資料是由 `data` 分支匯出（執行 `bun run dump-data` 前，需先 `git fetch origin data:data`）。

### 架構概覽 · Architecture

- **前端網頁 (Web app)**：部署於 GitHub Pages（`garbage.yukai.dev`）。
- **資料更新 (Data pipeline)**：由 GitHub Actions 每週以 `scripts/data/update.ts` 抓取並驗證各縣市開放資料，寫入獨立的 `data` 分支；資料有變動時自動重新部署，失敗時自動開 Issue。
- **路線軌跡 (Routes)**：依據各路線停靠點順序，每週透過 Valhalla 預先計算實際道路軌跡。
- **即時位置 (Live trucks)**：新北與台中的官方 GPS 開放資料由 MCP 專案的 `/live/<city>` 代理（處理 CORS、快取 30 秒），網頁每 30 秒更新一次。
- **MCP 伺服器 (MCP server)**：位於 [`mcp/`](mcp/) 目錄，獨立部署於 Vercel，並與前端共用同一套縣市資料轉換器（`src/cities`）。

若想新增其他縣市或了解專案開發規範，請參閱 [`AGENTS.md`](AGENTS.md) 與 [`docs/`](docs/) 目錄下的技術文件。

## 致謝 · Credits

- 由 [Yukaii](https://github.com/Yukaii) 開發維護，感謝 [PastLeo](https://github.com/pastleo) 貢獻。
- 地圖圖資 © [OpenStreetMap](https://www.openstreetmap.org/copyright) 貢獻者，圖磚由 [CARTO](https://carto.com/attributions) 提供，並使用 [MapLibre GL](https://maplibre.org) 繪製。
- 清運路線與停靠點資料版權歸屬各縣市政府與[環境部環境管理署](https://www.moenv.gov.tw/)，依政府網站資料開放宣告與開放資料授權條款使用。

## 授權 · License

程式碼採用 [MIT License](LICENSE) 授權；各縣市開放資料則依其原授權條款提供。
