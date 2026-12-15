import {
  ACCEPT_ITEMS,
  BAG_OPTIONS,
  COMMUNITY_CITIES,
  LIMITS,
  MIXED_OPTIONS,
  PLACE_TYPES,
  validateReport,
} from '../../src/community/schema';
import type { Env } from './env';
import { purgeList } from './public';
import { parseAccepts, type ReportRow, type Status } from './rows';
import { escapeHtml as e, taipeiDay } from './util';

/**
 * The review dashboard (behind Cloudflare Access; see access.ts). Plain server-rendered HTML and
 * forms: no scripts, so its CSP can forbid them, and it works the same on a phone.
 */

const TABS: { status: Status; label: string }[] = [
  { status: 'pending', label: '待審核' },
  { status: 'disputed', label: '被回報有誤' },
  { status: 'approved', label: '已公開' },
  { status: 'rejected', label: '已駁回' },
];

const CITY_LABELS: Record<string, string> = {
  taipei: '臺北市', 'new-taipei': '新北市', keelung: '基隆市', taoyuan: '桃園市', hsinchu: '新竹市', taichung: '臺中市',
  tainan: '臺南市', kaohsiung: '高雄市', yilan: '宜蘭縣', changhua: '彰化縣', yunlin: '雲林縣',
  'hsinchu-county': '新竹縣', miaoli: '苗栗縣', nantou: '南投縣', 'chiayi-city': '嘉義市', 'chiayi-county': '嘉義縣',
  pingtung: '屏東縣', hualien: '花蓮縣', taitung: '臺東縣', penghu: '澎湖縣', kinmen: '金門縣', lienchiang: '連江縣',
};
const MIXED_LABELS: Record<string, string> = { yes: '紙類和容器可以一起交', no: '要分開交' };
const BAG_LABELS: Record<string, string> = { yes: '可以用塑膠袋裝', clear: '只收透明袋', no: '不能用袋子，要倒出來' };
const PLACE_LABELS: Record<string, string> = { business: '回收商', community: '社區回收站', shop: '店家回收', other: '其他' };
const ACCEPT_LABELS: Record<string, string> = {
  paper: '紙類', plastic: '塑膠', metal: '金屬', glass: '玻璃', battery: '電池', electronics: '電子產品', clothes: '衣物', cooking_oil: '廢食用油',
};

const PAGE_SIZE = 100;

const CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  'frame-src https://www.openstreetmap.org',
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
].join('; ');

function html(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': CSP,
      'cache-control': 'no-store',
      // Not no-referrer: with it, browsers send `Origin: null` on form posts and sameOrigin() refuses them
      'referrer-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    },
  });
}

function ago(ms: number, now: number): string {
  const minutes = Math.round((now - ms) / 60_000);
  if (minutes < 60) return `${minutes} 分鐘前`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} 小時前`;
  return `${Math.round(hours / 24)} 天前`;
}

function select(name: string, options: readonly string[], labels: Record<string, string>, value: string | null, allowEmpty = true): string {
  return `<select name="${name}">${allowEmpty ? `<option value="">（未填）</option>` : ''}${options
    .map(option => `<option value="${option}"${option === value ? ' selected' : ''}>${e(labels[option] ?? option)}</option>`)
    .join('')}</select>`;
}

function field(label: string, control: string): string {
  return `<label><span>${label}</span>${control}</label>`;
}

function reportCard(row: ReportRow, env: Env, now: number): string {
  const site = env.SITE_URL;
  const meta = [
    `<b class="kind ${row.kind}">${row.kind === 'stop' ? '站點補充' : '回收點'}</b>`,
    e(CITY_LABELS[row.city] ?? row.city),
    `送出 ${ago(row.created_at, now)}`,
    `觀察 ${e(row.observed)}`,
    `語言 ${e(row.locale)}`,
    row.status !== 'pending' ? `👍 ${row.confirms} · 👎 ${row.disputes}` : '',
  ].filter(Boolean);

  let where: string;
  let fields: string;
  if (row.kind === 'stop') {
    where = `<p class="where">${e(row.stop_label ?? row.point_id)} · <a href="${e(`${site}/?point=${encodeURIComponent(row.point_id ?? '')}`)}" target="_blank" rel="noopener">在地圖上看</a></p>`;
    fields = [
      field('混收', select('mixed', MIXED_OPTIONS, MIXED_LABELS, row.mixed)),
      field('袋子', select('bags', BAG_OPTIONS, BAG_LABELS, row.bags)),
    ].join('');
  } else {
    const lat = row.lat ?? 0;
    const lng = row.lng ?? 0;
    const bbox = [lng - 0.003, lat - 0.002, lng + 0.003, lat + 0.002].join(',');
    where = `<iframe title="位置" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&amp;layer=mapnik&amp;marker=${lat},${lng}"></iframe>
<p class="where"><a href="${e(`${site}/?lat=${lat}&lng=${lng}&zoom=18`)}" target="_blank" rel="noopener">在垃圾車地圖上看</a> · <a href="https://www.google.com/maps/search/?api=1&amp;query=${lat},${lng}" target="_blank" rel="noopener">Google 地圖</a></p>`;
    const accepts = new Set(parseAccepts(row.accepts));
    fields = [
      field('類型', select('placeType', PLACE_TYPES, PLACE_LABELS, row.place_type, false)),
      field('名稱', `<input name="name" maxlength="${LIMITS.name}" value="${e(row.name)}">`),
      field('地址', `<input name="address" maxlength="${LIMITS.address}" value="${e(row.address)}">`),
      field('時間', `<input name="hours" maxlength="${LIMITS.hours}" value="${e(row.hours)}">`),
      field('緯度', `<input name="lat" inputmode="decimal" value="${lat}">`),
      field('經度', `<input name="lng" inputmode="decimal" value="${lng}">`),
      `<fieldset><legend>收什麼</legend>${ACCEPT_ITEMS.map(
        item => `<label class="check"><input type="checkbox" name="accepts" value="${item}"${accepts.has(item) ? ' checked' : ''}>${ACCEPT_LABELS[item]}</label>`,
      ).join('')}</fieldset>`,
    ].join('');
  }

  const actions: string[] = [];
  if (row.status !== 'approved') actions.push(`<button name="action" value="approve" class="primary">${row.status === 'disputed' ? '仍正確，重新公開' : '核准公開'}</button>`);
  else actions.push(`<button name="action" value="approve">儲存修改</button>`);
  if (row.status === 'approved' || row.status === 'disputed') actions.push(`<button name="action" value="reject">下架</button>`);
  if (row.status === 'pending') actions.push(`<button name="action" value="reject">駁回</button>`);
  if (row.status === 'pending' && row.source_hash) {
    actions.push(`<button name="action" value="ban" class="danger" title="駁回這個來源今天送的所有回報，並封鎖到今天結束">駁回並封鎖來源</button>`);
  }

  return `<article>
<p class="meta">${meta.join(' · ')}</p>
${where}
<form method="post" action="/admin/reports/${e(row.id)}">
<div class="grid">${fields}</div>
${field('說明', `<textarea name="note" maxlength="${LIMITS.note}" rows="3">${e(row.note)}</textarea>`)}
<p class="actions">${actions.join('')}</p>
</form>
</article>`;
}

const STYLE = `
:root{color-scheme:light dark;font-family:system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;--line:#d4d4d8;--muted:#71717a;--card:#fff;--bg:#f4f4f5}
@media (prefers-color-scheme:dark){:root{--line:#3f3f46;--muted:#a1a1aa;--card:#18181b;--bg:#09090b}}
body{margin:0;background:var(--bg);font-size:15px;line-height:1.5}
header{position:sticky;top:0;background:var(--card);border-bottom:1px solid var(--line);padding:.75rem 1rem;display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;z-index:1}
h1{font-size:1rem;margin:0}
nav{display:flex;gap:.25rem;flex-wrap:wrap}
nav a{padding:.25rem .6rem;border-radius:999px;text-decoration:none;color:inherit;border:1px solid var(--line)}
nav a[aria-current]{background:#18181b;color:#fff;border-color:#18181b}
@media (prefers-color-scheme:dark){nav a[aria-current]{background:#fafafa;color:#18181b}}
header form{margin-left:auto;display:flex;gap:.25rem}
main{max-width:760px;margin:0 auto;padding:1rem;display:grid;gap:1rem}
article{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:1rem}
.meta{margin:0 0 .5rem;color:var(--muted);font-size:13px}
.kind{color:#fff;border-radius:6px;padding:0 .4rem;font-weight:600}.kind.stop{background:#0284c7}.kind.place{background:#16a34a}
.where{margin:.25rem 0 .75rem;font-weight:600}
iframe{width:100%;height:200px;border:1px solid var(--line);border-radius:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.5rem}
label{display:grid;gap:.15rem;font-size:13px;color:var(--muted)}
label.check{display:inline-flex;gap:.25rem;align-items:center;margin-right:.75rem;color:inherit}
fieldset{grid-column:1/-1;border:1px solid var(--line);border-radius:8px}
input,select,textarea{font:inherit;color:inherit;background:transparent;border:1px solid var(--line);border-radius:8px;padding:.35rem .5rem}
textarea{width:100%;box-sizing:border-box;resize:vertical}
.actions{display:flex;gap:.5rem;flex-wrap:wrap;margin:.75rem 0 0}
button{font:inherit;padding:.4rem .9rem;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}
button.primary{background:#16a34a;border-color:#16a34a;color:#fff;font-weight:600}
button.danger{color:#dc2626;border-color:#dc2626}
.empty{color:var(--muted);text-align:center;padding:3rem 0}
.flash{background:#dcfce7;color:#14532d;border-radius:8px;padding:.5rem .75rem}
`;

export async function renderDashboard(request: Request, env: Env, email: string, now: number): Promise<Response> {
  const url = new URL(request.url);
  const tab = (TABS.find(item => item.status === url.searchParams.get('tab'))?.status ?? 'pending') as Status;
  const city = (COMMUNITY_CITIES as readonly string[]).includes(url.searchParams.get('city') ?? '') ? url.searchParams.get('city') : null;
  const done = url.searchParams.get('done');

  const { results: counts } = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM reports GROUP BY status').all<{ status: Status; n: number }>();
  const countOf = (status: Status) => counts.find(row => row.status === status)?.n ?? 0;
  // Oldest first while reviewing (a queue); newest first elsewhere
  const order = tab === 'pending' || tab === 'disputed' ? 'ASC' : 'DESC';
  const { results: rows } = await env.DB.prepare(
    `SELECT * FROM reports WHERE status = ?${city ? ' AND city = ?' : ''} ORDER BY created_at ${order} LIMIT ${PAGE_SIZE}`,
  )
    .bind(...(city ? [tab, city] : [tab]))
    .all<ReportRow>();

  const query = (status: Status) => `?tab=${status}${city ? `&amp;city=${city}` : ''}`;
  const flash = done ? `<p class="flash">${e({ approve: '已公開', reject: '已駁回／下架', ban: '已駁回並封鎖來源到今天結束' }[done] ?? '已更新')}</p>` : '';
  const body = `<!doctype html><html lang="zh-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>社群回報審核</title><style>${STYLE}</style></head><body>
<header><h1>社群回報審核</h1>
<nav>${TABS.map(item => `<a href="/admin${query(item.status)}"${item.status === tab ? ' aria-current="page"' : ''}>${item.label} ${countOf(item.status)}</a>`).join('')}</nav>
<form method="get" action="/admin"><input type="hidden" name="tab" value="${tab}">${select('city', COMMUNITY_CITIES, CITY_LABELS, city, true).replace('（未填）', '全部縣市')}<button>篩選</button></form>
</header>
<main>${flash}${rows.length ? rows.map(row => reportCard(row, env, now)).join('') : '<p class="empty">沒有回報</p>'}
<p class="meta">登入身分：${e(email)} · 今天（臺灣時間）${taipeiDay(now)}</p></main></body></html>`;
  return html(body);
}

/**
 * Refuses form posts from other sites. Access's cookie would ride along on a cross-site POST, so
 * without this a page elsewhere could approve or reject reports in the owner's name.
 */
function sameOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') === 'same-origin';
  if (origin === new URL(request.url).origin) return true;
  // `wrangler dev` rewrites the URL to the production host while the browser's Origin stays localhost
  return Boolean(env.DEV_ADMIN_EMAIL) && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function backTo(request: Request, status: Status, done: string): Response {
  const referer = request.headers.get('referer');
  const target = new URL(referer && new URL(referer).origin === new URL(request.url).origin ? referer : `/admin?tab=${status}`, request.url);
  target.searchParams.set('done', done);
  return new Response(null, { status: 303, headers: { location: `${target.pathname}${target.search}` } });
}

export async function handleAdminAction(request: Request, env: Env, id: string, now: number): Promise<Response> {
  if (!sameOrigin(request, env)) return html('<p>Forbidden</p>', 403);
  const row = await env.DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first<ReportRow>();
  if (!row) return html('<p>找不到這則回報</p>', 404);
  const form = await request.formData();
  const action = form.get('action');
  const origin = new URL(request.url).origin;

  if (action === 'approve') {
    const text = (name: string) => (form.get(name) as string | null) ?? undefined;
    // The edited fields go through the same validation as a visitor's report
    const validation = validateReport(
      {
        kind: row.kind,
        city: row.city,
        locale: row.locale,
        observed: row.observed,
        note: text('note'),
        pointId: row.point_id,
        stopLabel: row.stop_label,
        mixed: text('mixed'),
        bags: text('bags'),
        lat: row.kind === 'place' ? Number(text('lat')) : undefined,
        lng: row.kind === 'place' ? Number(text('lng')) : undefined,
        name: text('name'),
        address: text('address'),
        placeType: text('placeType'),
        hours: text('hours'),
        accepts: form.getAll('accepts'),
      },
      // Observed-month limits are for new reports; an old one can still be approved
      new Date(`${row.observed}-15T00:00:00Z`),
    );
    if (!validation.ok) return html(`<p>無法儲存：${e(validation.error)}。請回上一頁修正。</p>`, 400);
    const r = validation.report;
    await env.DB.prepare(
      `UPDATE reports SET status = 'approved', note = ?, mixed = ?, bags = ?, lat = ?, lng = ?, name = ?, address = ?, place_type = ?, hours = ?, accepts = ?,
         reviewed_at = ?, disputes = CASE WHEN status = 'approved' THEN disputes ELSE 0 END, source_hash = NULL WHERE id = ?`,
    )
      .bind(
        r.note ?? null, r.mixed ?? null, r.bags ?? null, r.lat ?? null, r.lng ?? null, r.name ?? null, r.address ?? null,
        r.placeType ?? null, r.hours ?? null, r.accepts?.join(',') ?? null, now, id,
      )
      .run();
    await purgeList(origin, row.city);
    return backTo(request, row.status, 'approve');
  }

  if (action === 'reject') {
    await env.DB.prepare("UPDATE reports SET status = 'rejected', reviewed_at = ?, source_hash = NULL WHERE id = ?").bind(now, id).run();
    await purgeList(origin, row.city);
    return backTo(request, row.status, 'reject');
  }

  if (action === 'ban' && row.source_hash) {
    await env.DB.batch([
      env.DB.prepare('INSERT OR REPLACE INTO bans (source_hash, day) VALUES (?, ?)').bind(row.source_hash, taipeiDay(now)),
      env.DB.prepare("UPDATE reports SET status = 'rejected', reviewed_at = ?, source_hash = NULL WHERE source_hash = ? AND status = 'pending'").bind(
        now,
        row.source_hash,
      ),
    ]);
    return backTo(request, row.status, 'ban');
  }

  return html('<p>未知的動作</p>', 400);
}
