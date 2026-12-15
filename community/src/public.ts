import { COMMUNITY_CITIES, type CommunityData, DISPUTE_LIMIT, reportAge, STALE_MONTHS, validateReport } from '../../src/community/schema';
import { edgeCache, type Env } from './env';
import { INSERT_COLUMNS, insertValues, type ReportRow, toPlace, toStopNote } from './rows';
import { DAY_MS, json, newId, sourceHash, taipeiDay, verifyTurnstile } from './util';

const MAX_BODY = 8 * 1024;
/** Reports one visitor may send in a day, on top of the per-minute rate limit. */
export const DAILY_REPORTS = 20;
const LIST_MAX_AGE = 300;

type Headers = Record<string, string>;

async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Banned today, or over the per-minute limit: the same answer, so neither can be probed. */
async function throttled(env: Env, source: string): Promise<boolean> {
  const banned = await env.DB.prepare('SELECT 1 FROM bans WHERE source_hash = ?').bind(source).first();
  if (banned) return true;
  if (env.SUBMIT_LIMIT && !(await env.SUBMIT_LIMIT.limit({ key: source })).success) return true;
  return false;
}

export async function handleSubmit(request: Request, env: Env, now: number, cors: Headers): Promise<Response> {
  const body = await readJson(request);
  if (!body || typeof body !== 'object') return json({ error: 'body' }, 400, cors);

  const source = await sourceHash(request, env, now);
  if (await throttled(env, source)) return json({ error: 'rate_limited' }, 429, cors);
  const today = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE source_hash = ? AND created_at > ?')
    .bind(source, now - DAY_MS)
    .first<{ n: number }>();
  if ((today?.n ?? 0) >= DAILY_REPORTS) return json({ error: 'rate_limited' }, 429, cors);

  const validation = validateReport(body, new Date(now));
  if (!validation.ok) return json({ error: validation.error }, 400, cors);

  const token = (body as { turnstileToken?: unknown }).turnstileToken;
  if (!(await verifyTurnstile(token, env.TURNSTILE_SECRET, request.headers.get('cf-connecting-ip')))) {
    return json({ error: 'turnstile' }, 403, cors);
  }

  const id = newId();
  await env.DB.prepare(`INSERT INTO reports (${INSERT_COLUMNS.join(', ')}) VALUES (${INSERT_COLUMNS.map(() => '?').join(', ')})`)
    .bind(...insertValues(id, validation.report, now, source))
    .run();
  return json({ ok: true, id }, 201, cors);
}

export async function handleVote(request: Request, env: Env, id: string, now: number, cors: Headers): Promise<Response> {
  const body = (await readJson(request)) as { vote?: unknown } | null;
  const vote = body?.vote;
  if (vote !== 'confirm' && vote !== 'dispute') return json({ error: 'vote' }, 400, cors);

  const source = await sourceHash(request, env, now);
  if (await throttled(env, source)) return json({ error: 'rate_limited' }, 429, cors);

  const row = await env.DB.prepare("SELECT city FROM reports WHERE id = ? AND status = 'approved'").bind(id).first<{ city: string }>();
  if (!row) return json({ error: 'not_found' }, 404, cors);

  // One vote per visitor per report per day; a repeat is accepted but not counted
  const inserted = await env.DB.prepare('INSERT OR IGNORE INTO votes (report_id, voter_hash, day, vote) VALUES (?, ?, ?, ?)')
    .bind(id, source, taipeiDay(now), vote)
    .run();
  if (inserted.meta.changes > 0) {
    if (vote === 'confirm') {
      await env.DB.prepare('UPDATE reports SET confirms = confirms + 1, confirmed_at = ? WHERE id = ?').bind(now, id).run();
    } else {
      // Enough "no longer true" votes take it off the map and back to the review queue
      await env.DB.prepare(
        "UPDATE reports SET disputes = disputes + 1, status = CASE WHEN disputes + 1 >= ? THEN 'disputed' ELSE status END WHERE id = ?",
      )
        .bind(DISPUTE_LIMIT, id)
        .run();
    }
    await purgeList(new URL(request.url).origin, row.city);
  }
  return json({ ok: true }, 200, cors);
}

/** The feed's cache key: its own URL on whichever host serves the Worker. */
function listKey(origin: string, city: string): Request {
  return new Request(`${origin}/v1/community/${city}`);
}

/** Drops the cached feed for a city in this data centre (others expire within LIST_MAX_AGE). */
export async function purgeList(origin: string, city: string): Promise<void> {
  await edgeCache()?.delete(listKey(origin, city));
}

export async function listCommunity(env: Env, city: string, now: number): Promise<CommunityData> {
  const { results } = await env.DB.prepare("SELECT * FROM reports WHERE status = 'approved' AND city = ? ORDER BY created_at DESC")
    .bind(city)
    .all<ReportRow>();
  const data: CommunityData = { stops: [], places: [] };
  for (const row of results) {
    const item = row.kind === 'stop' ? toStopNote(row) : toPlace(row);
    if (reportAge(item, new Date(now)) >= STALE_MONTHS) continue;
    if (row.kind === 'stop') data.stops.push(item as ReturnType<typeof toStopNote>);
    else data.places.push(item as ReturnType<typeof toPlace>);
  }
  return data;
}

export async function handleList(request: Request, env: Env, city: string, now: number, cors: Headers): Promise<Response> {
  if (!(COMMUNITY_CITIES as readonly string[]).includes(city)) return json({ error: 'city' }, 404, cors);
  const cache = edgeCache();
  const key = listKey(new URL(request.url).origin, city);
  const cached = await cache?.match(key);
  const withCors = (res: Response) => {
    const out = new Response(res.body, res);
    for (const [name, value] of Object.entries(cors)) out.headers.set(name, value);
    return out;
  };
  if (cached) return withCors(cached);

  const res = json(await listCommunity(env, city, now), 200, { 'cache-control': `public, max-age=${LIST_MAX_AGE}` });
  await cache?.put(key, res.clone());
  return withCors(res);
}

/** Daily: forget votes and bans from earlier days, source hashes after 30 days, rejected reports after 90. */
export async function cleanup(env: Env, now: number): Promise<void> {
  const yesterday = taipeiDay(now - DAY_MS);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM votes WHERE day < ?').bind(yesterday),
    env.DB.prepare('DELETE FROM bans WHERE day < ?').bind(taipeiDay(now)),
    env.DB.prepare('UPDATE reports SET source_hash = NULL WHERE source_hash IS NOT NULL AND created_at < ?').bind(now - 30 * DAY_MS),
    env.DB.prepare("DELETE FROM reports WHERE status = 'rejected' AND reviewed_at < ?").bind(now - 90 * DAY_MS),
  ]);
}
