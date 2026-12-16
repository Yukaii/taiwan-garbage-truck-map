/**
 * /privacy/: the site's privacy policy, Traditional Chinese first and English below (#en).
 *
 * Every statement here was checked against the code or the services' own documentation when it
 * was written. When tracking, storage, ads or third-party requests change, update this page and
 * PRIVACY_UPDATED in the same change. Plain HTML with no scripts besides the theme, no analytics,
 * no ads: the page has to work, and say the same thing, with JavaScript off.
 */

export const PRIVACY_PATH = '/privacy/';
/** Change only when the wording changes (not on every build). */
export const PRIVACY_UPDATED = '2026-12-16';

const REPO = 'https://github.com/Yukaii/taiwan-garbage-truck-map';
/** Privacy questions and deletion requests (the owner approved publishing this address). */
export const PRIVACY_EMAIL = 'privacy@yukai.dev';
/** Public, for general questions only. */
export const PRIVACY_ISSUES_URL = `${REPO}/issues`;

/** Links Google asks sites using Analytics and AdSense to give their visitors. */
export const PRIVACY_LINKS = {
  googlePartnerSites: 'https://policies.google.com/technologies/partner-sites',
  googleAdsSettings: 'https://www.google.com/settings/ads',
  aboutAds: 'https://www.aboutads.info/choices/',
  gaOptOut: 'https://tools.google.com/dlpage/gaoptout',
} as const;

const L = PRIVACY_LINKS;
const a = (href: string, text: string) => `<a href="${href}">${text}</a>`;

const zh = `
<article id="zh" lang="zh-Hant-TW">
<h1>隱私權政策</h1>
<p class="meta">最後更新：<time datetime="${PRIVACY_UPDATED}">2026 年 12 月 16 日</time> · <a href="#en" lang="en">English</a></p>
<p>垃圾車地圖（garbage.yukai.dev）是個人維護的${a(REPO, '開源專案')}。這一頁說明使用本站時有哪些資料被收集、誰會收到、用來做什麼，以及你可以怎麼拒絕或刪除。</p>

<section class="summary" aria-labelledby="zh-summary">
<h2 id="zh-summary">重點</h2>
<ul>
<li>不用註冊，也沒有帳號。你的收藏和設定只存在瀏覽器裡，不會存到伺服器。本站唯一的資料庫存放你主動送出的社群回報（見下方）。</li>
<li>收藏的站點、語言、外觀等設定只存在你的瀏覽器裡。</li>
<li>本站用 Google Analytics 統計使用情形，地圖頁用 Google AdSense 顯示廣告。兩者由 Google 處理，會使用 Cookie。</li>
<li>你的所在位置、地圖位置、搜尋文字和選取的站點，不會放進網址，也不會傳給 Google Analytics 或 AdSense。</li>
</ul>
</section>

<section aria-labelledby="zh-ga">
<h2 id="zh-ga">Google Analytics（使用統計）</h2>
<p>用來了解有多少人使用、哪些功能有用、搜尋是否找得到結果，以改善網站。互動地圖、介紹頁（/welcome/）、規則指南（/guide/），以及各縣市時間表、即時動態、垃圾桶與自行送交地點的說明頁會載入 Google Analytics；這一頁不會。</p>
<p>Google Analytics 會設定 Cookie（例如 <code>_ga</code>），並收到：</p>
<ul>
<li>你開啟的網頁網址和標題（從廣告或活動連結進來時，包含網址上的活動標記）、從哪個網頁連過來、裝置、瀏覽器、螢幕大小與語言，以及 Google 依網路連線推估的大致地區。</li>
<li>瀏覽、捲動和停留時間等自動記錄的事件。</li>
<li>你使用的功能，例如點選站點、收藏、加到行事曆、分享、切換語言或圖層。這些紀錄只附帶縣市、行政區、類型和數量等，不含站點編號。</li>
<li><strong>搜尋：</strong>只記錄搜尋的類型、結果筆數的大致範圍、是否放寬了條件、搜尋裡的縣市，以及整個搜尋只是一個行政區名稱時的那個行政區。不會記錄你輸入的文字。</li>
<li>你點的一般外部連結。「導航」和「加到 Google 日曆」的連結不會被記錄。</li>
<li><strong>社群回報：</strong>打開或送出回報表單、按「還是這樣／不一樣了」、翻譯說明時，只記錄回報類型、縣市和語言，不含回報內容、站點編號或位置。</li>
</ul>
<p>本站在網頁載入時，會先把網址裡的地圖位置、搜尋文字和站點移除，再載入 Google 的程式，之後也不會再寫進網址。<strong>在上方的更新日期之前</strong>，含有地圖座標和搜尋文字的網址曾經被傳給 Google Analytics；這些資料依下面的保留期限保存，除非另行刪除。</p>
<p>本站的 Google Analytics 設定為：逐筆的事件資料保留 2 個月（彙總後的統計報表不受此限），未開啟 Google 信號（跨裝置的使用者辨識）。Google 如何使用這些資料，請見${a(L.googlePartnerSites, '「Google 如何使用合作夥伴網站或應用程式的資訊」')}。</p>
</section>

<section aria-labelledby="zh-ads">
<h2 id="zh-ads">Google AdSense（廣告）</h2>
<p>互動地圖頁會載入 Google AdSense 顯示廣告，收入用來支付網站維運；其他頁面沒有廣告。AdSense 看到的是同樣的網址，不含上面說的位置、搜尋和站點。</p>
<ul>
<li>Google 等第三方廣告供應商會使用 Cookie，依據你過去造訪本站或其他網站的紀錄放送廣告。</li>
<li>Google 使用廣告 Cookie，讓 Google 和它的合作夥伴可以依據你造訪本站和（或）網路上其他網站的紀錄，向你放送廣告。</li>
<li>你可以到 ${a(L.googleAdsSettings, 'Google 廣告設定')}停用個人化廣告，也可以到 ${a(L.aboutAds, 'www.aboutads.info')} 停用其他第三方供應商用於個人化廣告的 Cookie。</li>
</ul>
</section>

<section aria-labelledby="zh-others">
<h2 id="zh-others">其他會收到你連線的服務</h2>
<p>瀏覽器向下列服務下載內容時，對方會收到你的 IP 位址和瀏覽器資訊，這是網路運作的一般方式。本站不會另外把你的資料傳給它們。</p>
<ul>
<li><strong>GitHub Pages</strong>：託管本站的網頁和資料檔。GitHub 表示會為了安全記錄造訪者的 IP 位址。</li>
<li><strong>CARTO</strong>：提供底圖和地圖文字字型。和任何網路地圖一樣，瀏覽器會向它下載畫面上那一區的地圖圖塊。</li>
<li><strong>Esri（ArcGIS）</strong>：只在切換成衛星圖時使用，提供畫面上那一區的衛星影像（上面的地名仍由 CARTO 提供）。若 CARTO 暫時連不上，衛星圖改用 Esri 的地名圖層和 MapLibre 示範伺服器的字型。</li>
<li><strong>即時車輛位置（mcp.garbage.yukai.dev，架設在 Vercel）</strong>：地圖顯示新北市或台中市時，每 30 秒向它取得官方的垃圾車 GPS 位置。請求只包含縣市，不含你的位置，本站程式也不保存這些請求。</li>
<li><strong>Buy Me a Coffee</strong>：「關於本站」視窗裡的贊助按鈕圖片從它的網站載入。</li>
<li><strong>Google 地圖、Google 日曆</strong>：只在你點「導航」或「加到 Google 日曆」時開啟，連結裡是站點的位置和時間，不是你的位置。</li>
<li><strong>社群回報（api.garbage.yukai.dev，架設在 Cloudflare）</strong>：地圖顯示某個縣市時，向它取得該縣市已公開的社群回報，請求只包含縣市。按「還是這樣／不一樣了」時，送出的是那則回報的編號。</li>
<li><strong>Cloudflare Turnstile</strong>：只在打開回報表單時載入，用來確認送出的不是機器人。Cloudflare 會收到你的 IP 位址和瀏覽器資訊，大多數情況下不需要你做任何動作。</li>
<li><strong>你分享的連結</strong>：分享或複製站點時，連結裡會有站點編號，收到連結的人和你用來傳送的 App 都看得到。</li>
</ul>
</section>

<section aria-labelledby="zh-community">
<h2 id="zh-community">社群回報</h2>
<p>你可以補充站點的回收規則，或回報政府資料裡沒有的回收地點。這是本站唯一會保存在伺服器上的資料，存在 Cloudflare D1 資料庫裡。</p>
<ul>
<li><strong>保存的內容：</strong>你填寫的內容（回答、說明、名稱、地址、時間）、觀察月份、你使用的語言、站點編號或你在地圖上指定的地點位置，以及送出時間。不會保存你的所在位置、帳號或聯絡方式。</li>
<li><strong>公開：</strong>每則回報都先經過人工審核，通過後公開在地圖上，也可能被轉存為開放資料。請不要填寫任何人的個人資料。送出即同意以 CC0（公眾領域）釋出你寫的內容。</li>
<li><strong>防濫用：</strong>為了限制送出次數、避免同一人重複投票和暫時封鎖濫用者，伺服器會用只存在伺服器上的密鑰，把當天日期、IP 位址和 User-Agent 雜湊成一個當天的代號，和回報一起存放。它每天更換，無法還原成 IP 位址；回報審核後即刪除，未審核的最多保留 30 天。投票紀錄和封鎖紀錄在隔天刪除。IP 位址本身不會被保存。</li>
<li><strong>刪除：</strong>被駁回的回報在 90 天後刪除；已公開的回報若 18 個月沒有人確認，就不再顯示。想刪除你送出的回報，請寄信到下方的隱私聯絡信箱，並告訴我們回報的內容和大約時間。</li>
</ul>
</section>

<section aria-labelledby="zh-local">
<h2 id="zh-local">只存在你裝置上的資料</h2>
<p>下列資料存在瀏覽器的儲存空間和離線快取，不會傳到本站的伺服器：</p>
<ul>
<li>收藏的站點（站點編號）。</li>
<li>語言、外觀（淺色或深色）、上次選的縣市、垃圾桶和送交地點圖層的開關。</li>
<li>造訪次數，以及安裝提示、分享提示是否已關閉。</li>
<li>目前分頁的地圖位置、搜尋文字和別人分享給你的站點，存在只屬於這個分頁的 <code>sessionStorage</code>，讓重新整理後能回到原處；關閉分頁或重新開啟網站時就會清除。</li>
<li>離線快取：網站程式、各縣市站點資料、路線和翻譯檔，讓你沒有網路時也能查詢。</li>
<li>定位：只有你允許時才讀取，只在瀏覽器裡用來移動地圖、標出你的位置和計算距離，本站不會把座標傳到任何地方。</li>
<li>行事曆提醒（.ics 檔）在你的裝置上產生後下載。</li>
</ul>
</section>

<section aria-labelledby="zh-choices">
<h2 id="zh-choices">如何拒絕或刪除</h2>
<ul>
<li><strong>刪除本機資料：</strong>在瀏覽器設定裡清除 garbage.yukai.dev 的 Cookie 和網站資料。這也會刪除你的收藏。若已加到主畫面，移除這個 App 即可。</li>
<li><strong>停止定位：</strong>拒絕定位權限，或之後在瀏覽器設定裡撤銷。</li>
<li><strong>不讓 Google Analytics 收集：</strong>安裝 ${a(L.gaOptOut, 'Google Analytics 停用外掛程式')}，或使用會封鎖追蹤的瀏覽器或外掛。封鎖後本站仍可正常使用。</li>
<li><strong>個人化廣告：</strong>請見上方的 Google 廣告設定和 www.aboutads.info。</li>
</ul>
</section>

<section aria-labelledby="zh-mcp">
<h2 id="zh-mcp">給 AI 助理用的 MCP 伺服器</h2>
<p>${a('https://mcp.garbage.yukai.dev/mcp', 'mcp.garbage.yukai.dev')} 另外提供 AI 助理查詢垃圾車資料（MCP）。它會把匿名的使用統計送到另一個 Google Analytics 資源：用了哪個工具、縣市、結果筆數、回應時間，以及 AI 用戶端自稱的名稱和版本。為了估算每天有多少不同的使用者，每筆統計會附上一個當天的代號：用只存在伺服器上的密鑰，把日期、IP 位址和 User-Agent 一起雜湊後截短而成。它每天更換，無法還原成 IP 位址（每個代號對應數千個位址），也無法用來跨日追蹤。不記錄座標、搜尋文字、站點編號、IP 位址或錯誤訊息，伺服器程式也不保存查詢內容。</p>
</section>

<section aria-labelledby="zh-changes">
<h2 id="zh-changes">變更與聯絡方式</h2>
<p>內容有變更時會更新上方的日期，每次修改都可以在 ${a(`${REPO}/commits/main/scripts/privacy.ts`, 'GitHub 的修改紀錄')}查看。</p>
<p>隱私權相關問題或刪除資料的請求，請寄信到 ${a(`mailto:${PRIVACY_EMAIL}`, PRIVACY_EMAIL)}。</p>
<p>與個人資料無關的一般問題，也可以到 ${a(PRIVACY_ISSUES_URL, 'GitHub Issues')} 留言。Issues 是公開的，請不要在裡面留下地址、電話等個人資料。</p>
</section>
</article>`;

const en = `
<article id="en" lang="en">
<h1>Privacy policy</h1>
<p class="meta">Last updated: <time datetime="${PRIVACY_UPDATED}">16 December 2026</time> · <a href="#zh" lang="zh-Hant-TW">中文版</a></p>
<p>Taiwan Garbage Truck Map (garbage.yukai.dev) is an ${a(REPO, 'open-source project')} run by one person. This page explains what data is collected when you use it, who receives it and why, and how to refuse or delete it. If the two versions differ, the Chinese version above applies.</p>

<section class="summary" aria-labelledby="en-summary">
<h2 id="en-summary">In short</h2>
<ul>
<li>No sign-up and no accounts. Your starred stops and settings stay in your browser, never on a server. The site's only database holds the community reports you choose to send (see below).</li>
<li>Starred stops and settings such as language and theme stay in your browser.</li>
<li>The site uses Google Analytics to count usage, and Google AdSense to show ads on the map page. Both are run by Google and use cookies.</li>
<li>Your location, the map's position, what you search for and the stop you select are not put in the page address and are not sent to Google Analytics or AdSense.</li>
</ul>
</section>

<section aria-labelledby="en-ga">
<h2 id="en-ga">Google Analytics (usage statistics)</h2>
<p>Used to learn how many people use the site, which features help, and whether searches find anything, so the site can be improved. The interactive map, the introduction page (/welcome/), the practical rule guides (/guide/), and the city schedule, live-status, trash-bin and drop-off pages load Google Analytics; this page doesn't.</p>
<p>Google Analytics sets cookies (such as <code>_ga</code>) and receives:</p>
<ul>
<li>The address and title of the page you open (including campaign tags if you arrived from an ad or campaign link), the page that linked to it, your device, browser, screen size and language, and an approximate region Google infers from your connection.</li>
<li>Automatic page view, scroll and engagement events.</li>
<li>The features you use, such as selecting a stop, starring it, adding it to a calendar, sharing, or switching language or map layers. These carry city or district names, categories and counts, not stop IDs.</li>
<li><strong>Searches:</strong> only the kind of search, a range for the number of results, whether the search had to be broadened, the city it names, and the district only when the whole search is a district name. Never the text you typed.</li>
<li>General external links you click. Directions and "add to Google Calendar" links are not recorded.</li>
<li><strong>Community reports:</strong> opening or sending a report form, voting "still true" or "it's changed", and translating a note record only the kind of report, the city and the languages, never what the report says, the stop ID or a location.</li>
</ul>
<p>When a page loads, the site removes any map position, search text and stop from its address before Google's code loads, and never writes them back. <strong>Before the update date above</strong>, page addresses containing map coordinates and search text were sent to Google Analytics; that data is kept under the retention period below unless deleted.</p>
<p>This site's Google Analytics keeps event-level data for 2 months (aggregated reports are not affected) and has Google signals (cross-device user identification) turned off. For how Google uses this data, see ${a(L.googlePartnerSites, 'How Google uses information from sites or apps that use our services')}.</p>
</section>

<section aria-labelledby="en-ads">
<h2 id="en-ads">Google AdSense (ads)</h2>
<p>The interactive map page loads Google AdSense to show ads, which help pay for running the site. Other pages have no ads. AdSense sees the same page address, without the location, search and stop details described above.</p>
<ul>
<li>Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites.</li>
<li>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to this site and/or other sites on the Internet.</li>
<li>You can opt out of personalised advertising in ${a(L.googleAdsSettings, 'Google Ads Settings')}, and opt out of other third-party vendors' cookies for personalised advertising at ${a(L.aboutAds, 'www.aboutads.info')}.</li>
</ul>
</section>

<section aria-labelledby="en-others">
<h2 id="en-others">Other services your browser connects to</h2>
<p>When your browser downloads something from these services, they receive your IP address and browser details, as with any website. The site sends them nothing else about you.</p>
<ul>
<li><strong>GitHub Pages</strong> hosts the site's pages and data files. GitHub says it logs visitors' IP addresses for security purposes.</li>
<li><strong>CARTO</strong> provides the base map and its fonts. As with any web map, your browser requests the tiles for the area on screen.</li>
<li><strong>Esri (ArcGIS)</strong> provides satellite imagery of the area on screen, only when you switch to the satellite view (the place names on it still come from CARTO). If CARTO can't be reached, the satellite view uses Esri's labels and fonts from the MapLibre demo server instead.</li>
<li><strong>Live truck positions (mcp.garbage.yukai.dev, hosted on Vercel):</strong> while the map shows New Taipei or Taichung, it fetches the official truck GPS positions from here every 30 seconds. The request names only the city, not your location, and the site's code does not store these requests.</li>
<li><strong>Buy Me a Coffee</strong>: the support button image in the About dialog is loaded from its site.</li>
<li><strong>Google Maps and Google Calendar</strong> open only when you tap directions or "add to Google Calendar". The link holds the stop's location and time, not yours.</li>
<li><strong>Community reports (api.garbage.yukai.dev, hosted on Cloudflare):</strong> while the map shows a city, it fetches that city's published community reports from here; the request names only the city. Voting "still true" or "it's changed" sends that report's ID.</li>
<li><strong>Cloudflare Turnstile</strong> loads only when you open a report form, to check that a person is sending it. Cloudflare receives your IP address and browser details; most of the time you don't need to do anything.</li>
<li><strong>Links you share:</strong> when you share or copy a stop, the link contains its stop ID, which the recipient and the app you send it with can see.</li>
</ul>
</section>

<section aria-labelledby="en-community">
<h2 id="en-community">Community reports</h2>
<p>You can add a stop's recycling rules, or report a place that takes recycling and isn't in the government data. This is the only data the site keeps on a server, in a Cloudflare D1 database.</p>
<ul>
<li><strong>What is kept:</strong> what you fill in (answers, notes, name, address, hours), the month you saw it, your language, the stop ID or the position of the place you marked on the map, and when you sent it. Not your own location, an account or contact details.</li>
<li><strong>Public:</strong> every report is reviewed by hand and, if approved, shown on the map; it may also be published as open data. Please don't include anyone's personal details. By sending, you release what you wrote under CC0 (public domain).</li>
<li><strong>Preventing abuse:</strong> to limit how often you can send, stop repeat votes and block abuse for the day, the server stores with each report a code for that day: a hash of the date, IP address and User-Agent made with a key that stays on the server. It changes every day and can't be turned back into the IP address; it is deleted when the report is reviewed, and after 30 days at most if it isn't. Vote and block records are deleted the next day. The IP address itself is never stored.</li>
<li><strong>Deletion:</strong> rejected reports are deleted after 90 days; published ones stop showing if nobody confirms them for 18 months. To have a report you sent deleted, email the privacy address below with what it said and roughly when you sent it.</li>
</ul>
</section>

<section aria-labelledby="en-local">
<h2 id="en-local">What stays on your device</h2>
<p>These are kept in your browser's storage and offline cache and are not sent to the site's servers:</p>
<ul>
<li>Starred stops (their stop IDs).</li>
<li>Language, theme (light or dark), the last city you chose, and whether the trash-bin and drop-off layers are on.</li>
<li>How many times you have visited, and whether you closed the install and share prompts.</li>
<li>The current tab's map view, search text and any stop someone shared with you, in <code>sessionStorage</code> for that tab only, so a reload returns you to the same place. It is cleared when the tab closes or you open the site afresh.</li>
<li>The offline cache: the app, each city's stop data, routes and translations, so you can look things up without a connection.</li>
<li>Your location, read only if you allow it and used only in your browser, to move the map, show where you are and measure distances. The site doesn't send the coordinates anywhere.</li>
<li>Calendar reminders (.ics files) are created on your device and downloaded.</li>
</ul>
</section>

<section aria-labelledby="en-choices">
<h2 id="en-choices">How to refuse or delete</h2>
<ul>
<li><strong>Delete local data:</strong> clear cookies and site data for garbage.yukai.dev in your browser settings. This also deletes your starred stops. If you added the site to your home screen, remove the app.</li>
<li><strong>Stop location access:</strong> deny the permission, or revoke it later in your browser settings.</li>
<li><strong>Stop Google Analytics:</strong> install the ${a(L.gaOptOut, 'Google Analytics opt-out browser add-on')}, or use a browser or extension that blocks trackers. The site still works when it is blocked.</li>
<li><strong>Personalised ads:</strong> see Google Ads Settings and www.aboutads.info above.</li>
</ul>
</section>

<section aria-labelledby="en-mcp">
<h2 id="en-mcp">The MCP server for AI assistants</h2>
<p>${a('https://mcp.garbage.yukai.dev/mcp', 'mcp.garbage.yukai.dev')} also lets AI assistants look up the collection data (MCP). It sends anonymous usage statistics to a separate Google Analytics property: which tool was used, the city, how many results, how long it took, and the name and version the AI client reports. To estimate how many different callers there are each day, each event carries a code for that day: a hash of the date, IP address and User-Agent made with a key that stays on the server, then shortened. It changes every day, can't be turned back into the IP address (each code matches thousands of addresses) and can't be used to follow anyone across days. It doesn't record coordinates, search text, stop IDs, IP addresses or error messages, and the server's code doesn't store queries.</p>
</section>

<section aria-labelledby="en-changes">
<h2 id="en-changes">Changes and contact</h2>
<p>When this policy changes, the date above is updated. Every change can be seen in ${a(`${REPO}/commits/main/scripts/privacy.ts`, 'the history on GitHub')}.</p>
<p>For privacy questions or requests to delete data, email ${a(`mailto:${PRIVACY_EMAIL}`, PRIVACY_EMAIL)}.</p>
<p>General questions that don't involve personal data can also go to ${a(PRIVACY_ISSUES_URL, 'GitHub Issues')}. Issues are public, so please don't include your address, phone number or other personal details.</p>
</section>
</article>`;

// Same light/dark rule as the map (src/utils/theme.ts): a saved choice wins, else the system theme.
const THEME_SCRIPT = `<script>try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.classList.add(t)}catch(e){}</script>`;

const LIGHT = '--bg:#fff;--fg:#17212b;--muted:#516070;--link:#0756a0;--line:#d8dee6;--card:#f5f7fa';
const DARK = '--bg:#0a0a0a;--fg:#e5e7eb;--muted:#9ca3af;--link:#7cc0ff;--line:#2a2f36;--card:#15181c';
const STYLE = `:root{${LIGHT};color-scheme:light dark}@media (prefers-color-scheme:dark){:root:not(.light){${DARK}}}:root.dark{${DARK}}:root.light{color-scheme:light}:root.dark{color-scheme:dark}`
  + 'body{font:1rem/1.75 system-ui,sans-serif;color:var(--fg);background:var(--bg);max-width:44rem;margin:auto;padding:1.25rem 1.25rem 3rem}'
  + 'a{color:var(--link)}h1{line-height:1.3;margin:.5rem 0 .25rem}h2{font-size:1.15rem;margin:2rem 0 .5rem}ul{padding-left:1.25rem}li{margin:.35rem 0}'
  + 'code{font-size:.9em;overflow-wrap:anywhere}.meta{color:var(--muted);font-size:.9rem;margin-top:0}'
  + '.summary{background:var(--card);border:1px solid var(--line);border-radius:.75rem;padding:.25rem 1rem .5rem;margin:1.25rem 0}.summary h2{margin-top:.75rem}'
  + 'header,footer{font-size:.9rem;color:var(--muted)}article+article{border-top:1px solid var(--line);margin-top:3rem;padding-top:1rem}footer{margin-top:3rem;border-top:1px solid var(--line);padding-top:1rem}';

export function renderPrivacyPage(): string {
  const origin = 'https://garbage.yukai.dev';
  const title = '隱私權政策 · Privacy policy｜垃圾車地圖';
  const description = '垃圾車地圖收集哪些資料、誰會收到、只存在你裝置上的資料，以及如何拒絕或刪除。What the Taiwan Garbage Truck Map collects, who receives it, and how to opt out.';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    url: origin + PRIVACY_PATH,
    description,
    inLanguage: ['zh-TW', 'en'],
    dateModified: PRIVACY_UPDATED,
    isPartOf: { '@id': `${origin}/#website` },
  };
  const head = `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${origin}${PRIVACY_PATH}"><link rel="icon" type="image/svg+xml" href="/favicon.svg">${THEME_SCRIPT}<style>${STYLE}</style><script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script></head>`;
  const header = '<header><nav aria-label="麵包屑"><a href="/">垃圾車地圖</a> › 隱私權政策</nav></header>';
  const footer = `<footer><a href="/">互動垃圾車地圖 · Map</a> · <a href="/welcome/">介紹 · About</a> · <a href="${REPO}">GitHub</a></footer>`;
  return `<!doctype html><html lang="zh-TW">${head}<body>${header}<main>${zh}${en}</main>${footer}</body></html>`;
}
