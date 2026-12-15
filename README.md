# 台灣垃圾車地圖

[garbage.yukai.dev](https://garbage.yukai.dev) · [MCP](https://mcp.garbage.yukai.dev) · [English](README-en.md)

查詢台灣垃圾車與資源回收車的停靠點、清運路線和到站時間，全台 22 縣市都有收錄（直轄市與各縣市；由環境部路線資料加 TGOS 地理編碼的縣市，部分無法定位的站點未收錄）。支援手機加入主畫面與離線瀏覽。

![台北市垃圾車停靠點地圖](docs/screenshot.png)

## 功能

- **停靠點與時間篩選**：依「現在」、「30 分鐘內」、「1 小時內」、「3 小時內」篩選站點，當日不收運的站點會變灰。
- **即時位置與路線**：新北、台中直接顯示官方即時 GPS；其餘縣市依班表推估，以虛線標示「班表預估」。點擊站點可查看整條路線的實際道路軌跡與沿途停靠點。
- **搜尋、收藏與分享**：可用行政區、里別、路名或路線搜尋（支援 `?q=大安區` 網址），也能收藏常用站點或複製單一站點連結（`?point=…`）。
- **台北市額外圖層**：可查看限時收受點（含週三、週日廚餘收受點）與路邊、捷運站、公園垃圾桶（`?bins=1`）。
- **離線與靜態時刻表**：加到手機主畫面後，站點資料會自動快取，離線也能查詢；各縣市與行政區皆有免 JS 的靜態時刻表（如 [`/taipei/da-an/`](https://garbage.yukai.dev/taipei/da-an/)）。
- **其他**：深色模式、衛星地圖，以及英、日、韓介面（外國旅客倒垃圾說明在 [`/welcome/`](https://garbage.yukai.dev/welcome/)）。

## 支援縣市

| 縣市 | 資料來源 | 每週收運日 | 即時 GPS |
| --- | --- | --- | --- |
| 台北市 | [台北市資料大平臺](https://data.taipei) | 週三、日停收 | - |
| 新北市 | [新北市政府資料開放平臺](https://data.ntpc.gov.tw) | 一般 / 回收 / 廚餘 | 有 |
| 基隆市 | [基隆垃圾車來了](https://green-cycle.klcg.gov.tw/) | 一般 / 回收 / 廚餘 | - |
| 桃園市 | [桃園垃圾清運路線查詢系統](https://route.tyoem.gov.tw/) | 一般 / 回收 / 廚餘 | - |
| 新竹市 | [新竹市清運車便民查詢網](https://7966.hccg.gov.tw/) | 一般 / 回收 / 廚餘 | - |
| 台中市 | [臺中市政府資料開放平臺](https://data.gov.tw/dataset/84004)（TGOS 地理編碼） | 一般 / 回收 | 有 |
| 台南市 | [臺南市政府資料開放平台](https://data.tainan.gov.tw/DataSet/Detail/57aaa860-bb03-43c2-a797-73971d6cc73d) | 一般 / 回收 | - |
| 高雄市 | [高雄市政府資料開放平臺](https://data.kcg.gov.tw)（TGOS 地理編碼） | 週三、日停收 | - |
| 宜蘭縣 | [宜蘭垃圾車APP清運點](https://data.gov.tw/dataset/128901) | 一般 / 回收（同車） | - |
| 彰化縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 雲林縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 新竹縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 苗栗縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 南投縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 嘉義市 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 嘉義縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 屏東縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 花蓮縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 台東縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 澎湖縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 金門縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |
| 連江縣 | [全國垃圾車清運路線查詢網](https://hwms.moenv.gov.tw/dispPageBox/route/routeCP.aspx?ddsPageID=ROUTE)（TGOS 地理編碼） | 一般 / 回收 / 廚餘 | - |

資料每週自動從各縣市與環境部公開來源更新，網站的「關於本站」會標示各縣市的更新日期。表定到站時間受路況與清運量影響會有誤差，建議提早出門。站點有誤或希望支援其他縣市，歡迎[開 Issue](https://github.com/Yukaii/taiwan-garbage-truck-map/issues)。

## MCP Server

透過免金鑰、唯讀的 [MCP](https://modelcontextprotocol.io) 伺服器，AI 助理可查詢全台 22 縣市的垃圾車站點和班表。新北市、台中市另有即時 GPS，台北市另可查詢垃圾自行送交地點與路邊垃圾桶。

```json
{
  "mcpServers": {
    "taiwan-garbage-truck-map": {
      "url": "https://mcp.garbage.yukai.dev/mcp"
    }
  }
}
```

可用工具：`list_cities`、`find_nearby_points`、`search_points`、`get_schedule`、`get_live_trucks`、`find_dropoff_sites`、`find_street_bins`。詳細說明見 [`mcp/README.md`](mcp/README.md) 與 [`/llms.txt`](https://garbage.yukai.dev/llms.txt)。

## 本機開發

前端使用 React 19、Vite、MapLibre GL、Tailwind CSS 與 Bun。

```bash
git fetch origin data:data   # 抓站點資料分支（首次執行）
bun install
bun run dump-data            # 匯出站點資料到 public/
bun run dev                  # 啟動開發伺服器
```

其他指令：

```bash
bun run typecheck   # TypeScript 型別檢查
bun run lint        # Biome lint
bun run test        # 執行測試
bun run build       # 建置正式版（含靜態時刻表與 sitemap）
```

### 架構

- 前端部署在 GitHub Pages（`garbage.yukai.dev`）。
- 站點資料由 GitHub Actions 每週透過 `scripts/data/update.ts` 抓取驗證並寫入獨立的 `data` 分支；路線軌跡每週以 Valhalla 預先計算。
- [`mcp/`](mcp/) 獨立部署在 Vercel，與前端共用 `src/cities` 的縣市資料轉換器，同時代理新北與台中的即時 GPS（`/live/<city>`，快取 30 秒）。

想新增縣市或看詳細開發規範，請參考 [`AGENTS.md`](AGENTS.md) 與 [`docs/`](docs/)。

## 致謝與授權

- 開發維護：[Yukaii](https://github.com/Yukaii)，感謝 [PastLeo](https://github.com/pastleo) 貢獻。
- 地圖圖資 © [OpenStreetMap](https://www.openstreetmap.org/copyright) 與 [CARTO](https://carto.com/attributions)，以 [MapLibre GL](https://maplibre.org) 繪製。
- 清運資料版權歸屬各縣市政府與[環境部環境管理署](https://www.moenv.gov.tw/)，依政府開放資料授權使用。
- 程式碼採用 [MIT License](LICENSE) 授權。
