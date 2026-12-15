import { afterEach, beforeEach, expect, mock, test } from 'bun:test';
import { DISPUTE_LIMIT } from '../../src/community/schema';
import { resetAccessKeyCache } from '../src/access';
import type { Env } from '../src/env';
import { handle } from '../src/index';
import { cleanup, DAILY_REPORTS } from '../src/public';
import { DAY_MS } from '../src/util';
import { testDatabase } from './d1';

const SITE = 'https://garbage.yukai.dev';
const API = 'https://api.garbage.yukai.dev';
const NOW = Date.parse('2026-12-15T04:00:00Z');

let env: Env & { DB: Awaited<ReturnType<typeof testDatabase>> };
let turnstileOk = true;
const realFetch = globalThis.fetch;

beforeEach(async () => {
  env = {
    DB: await testDatabase(),
    TURNSTILE_SECRET: 'secret',
    HASH_SECRET: 'hash-secret',
    ALLOWED_ORIGINS: SITE,
    SITE_URL: SITE,
  };
  turnstileOk = true;
  globalThis.fetch = mock(async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('turnstile')) return Response.json({ success: turnstileOk });
    throw new Error(`unexpected fetch ${url}`);
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
  resetAccessKeyCache();
});

const stopReport = { kind: 'stop', city: 'taipei', pointId: 'tp-abc', stopLabel: '大安區 復興南路一段100號', mixed: 'no', bags: 'clear', note: '保麗龍要另外交', locale: 'zh-TW', observed: '2026-12', turnstileToken: 'token' };
const placeReport = { kind: 'place', city: 'taipei', lat: 25.0330, lng: 121.5654, name: '某某資源回收場', placeType: 'business', accepts: ['paper', 'metal', 'nope'], hours: '08:00–17:00', locale: 'zh-TW', observed: '2026-11', turnstileToken: 'token' };

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`${API}${path}`, {
    method: 'POST',
    headers: { origin: SITE, 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'test', ...headers },
    body: JSON.stringify(body),
  });
}

async function submit(body: unknown, headers?: Record<string, string>, now = NOW) {
  const res = await handle(post('/v1/reports', body, headers), env, now);
  return { res, body: (await res.json()) as { id?: string; error?: string } };
}

const approve = (id: string, now = NOW) => env.DB.raw.query("UPDATE reports SET status = 'approved', reviewed_at = ?, source_hash = NULL WHERE id = ?").run(now, id);
const list = async (now = NOW) => (await handle(new Request(`${API}/v1/community/taipei`, { headers: { origin: SITE } }), env, now)).json() as Promise<{ stops: any[]; places: any[] }>;

test('a report is held for review, then published once approved', async () => {
  const { res, body } = await submit(stopReport);
  expect(res.status).toBe(201);
  expect(res.headers.get('access-control-allow-origin')).toBe(SITE);
  expect(await list()).toEqual({ stops: [], places: [] });

  approve(body.id!);
  const data = await list();
  expect(data.stops).toEqual([
    { id: body.id, locale: 'zh-TW', observed: '2026-12', note: '保麗龍要另外交', confirmedAt: '2026-12-15', confirms: 0, pointId: 'tp-abc', mixed: 'no', bags: 'clear' },
  ]);
  // The public feed never carries the reviewer's helper fields or the source hash
  expect(JSON.stringify(data)).not.toContain('stopLabel');
  expect(JSON.stringify(data)).not.toContain('source');
});

test('places keep only known accepted items and round the position', async () => {
  const { body } = await submit({ ...placeReport, lat: 25.0330123456 });
  approve(body.id!);
  const [place] = (await list()).places;
  expect(place).toMatchObject({ lat: 25.03301, lng: 121.5654, accepts: ['paper', 'metal'], placeType: 'business', name: '某某資源回收場' });
});

test('submissions are refused without Turnstile, from other origins, or when invalid', async () => {
  turnstileOk = false;
  expect((await submit(stopReport)).res.status).toBe(403);
  turnstileOk = true;
  expect((await submit(stopReport, { origin: 'https://evil.example' })).res.status).toBe(403);
  expect((await submit({ ...stopReport, city: 'tokyo' })).body.error).toBe('city');
  expect((await submit({ ...stopReport, observed: '2027-01' })).body.error).toBe('observed');
  expect((await submit({ ...placeReport, lat: 35.68, lng: 139.76 })).body.error).toBe('location');
  expect((await submit({ ...stopReport, mixed: undefined, bags: undefined, note: '   ' })).body.error).toBe('empty');
  expect(env.DB.raw.query('SELECT COUNT(*) AS n FROM reports').get()).toEqual({ n: 0 });
});

test('one visitor can send at most DAILY_REPORTS a day; the source hash rotates daily', async () => {
  for (let i = 0; i < DAILY_REPORTS; i++) expect((await submit(stopReport)).res.status).toBe(201);
  expect((await submit(stopReport)).res.status).toBe(429);
  // Another visitor is unaffected
  expect((await submit(stopReport, { 'cf-connecting-ip': '198.51.100.1' })).res.status).toBe(201);
  // The stored hash is neither the IP nor stable across days
  const hashes = env.DB.raw.query('SELECT DISTINCT source_hash AS h FROM reports').all() as { h: string }[];
  expect(hashes).toHaveLength(2);
  for (const { h } of hashes) expect(h).toMatch(/^[0-9a-f]{16}$/);
  expect((await submit(stopReport, {}, NOW + DAY_MS)).res.status).toBe(201);
});

test('votes: one per visitor per day; enough disputes take a report off the map', async () => {
  const { body } = await submit(stopReport);
  // Not published yet: no voting
  expect((await handle(post(`/v1/reports/${body.id}/vote`, { vote: 'confirm' }), env, NOW)).status).toBe(404);
  approve(body.id!, NOW - 200 * DAY_MS);

  await handle(post(`/v1/reports/${body.id}/vote`, { vote: 'confirm' }), env, NOW);
  await handle(post(`/v1/reports/${body.id}/vote`, { vote: 'confirm' }), env, NOW);
  const [note] = (await list()).stops;
  expect(note).toMatchObject({ confirms: 1, confirmedAt: '2026-12-15' });

  for (let i = 0; i < DISPUTE_LIMIT; i++) {
    expect((await handle(post(`/v1/reports/${body.id}/vote`, { vote: 'dispute' }, { 'cf-connecting-ip': `192.0.2.${i}` }), env, NOW)).status).toBe(200);
  }
  expect(env.DB.raw.query('SELECT status, disputes FROM reports').get()).toEqual({ status: 'disputed', disputes: DISPUTE_LIMIT });
  expect((await list()).stops).toEqual([]);
});

test('reports nobody has confirmed for 18 months drop out of the feed', async () => {
  const { body } = await submit({ ...stopReport, observed: '2025-01' });
  approve(body.id!, Date.parse('2025-01-20T00:00:00Z'));
  expect((await list(Date.parse('2026-06-01T00:00:00Z'))).stops).toHaveLength(1);
  expect((await list(Date.parse('2026-08-01T00:00:00Z'))).stops).toHaveLength(0);
});

test('cleanup forgets old votes, bans and source hashes, and deletes long-rejected reports', async () => {
  const { body } = await submit({ ...stopReport, observed: '2026-08' }, {}, NOW - 40 * DAY_MS);
  const rejected = await submit({ ...stopReport, observed: '2026-08' }, {}, NOW - 100 * DAY_MS);
  env.DB.raw.query("UPDATE reports SET status = 'rejected', reviewed_at = ? WHERE id = ?").run(NOW - 95 * DAY_MS, rejected.body.id!);
  env.DB.raw.query("INSERT INTO votes VALUES ('x', 'h', '2026-12-10', 'confirm')").run();
  env.DB.raw.query("INSERT INTO bans VALUES ('h', '2026-12-14')").run();
  await cleanup(env, NOW);
  expect(env.DB.raw.query('SELECT id, source_hash AS h FROM reports').all()).toEqual([{ id: body.id!, h: null }]);
  expect(env.DB.raw.query('SELECT COUNT(*) AS n FROM votes').get()).toEqual({ n: 0 });
  expect(env.DB.raw.query('SELECT COUNT(*) AS n FROM bans').get()).toEqual({ n: 0 });
});

// --- admin ---

async function makeAccessToken(claims: Record<string, unknown>) {
  const { publicKey, privateKey } = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1' };
  const b64 = (data: Uint8Array | string) => Buffer.from(data).toString('base64url');
  const unsigned = `${b64(JSON.stringify({ alg: 'RS256', kid: 'k1' }))}.${b64(JSON.stringify(claims))}`;
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(unsigned)));
  return { token: `${unsigned}.${b64(signature)}`, jwk };
}

async function withAccess(claims: Record<string, unknown>) {
  env.ACCESS_TEAM_DOMAIN = 'yukai.cloudflareaccess.com';
  env.ACCESS_AUD = 'aud-123';
  const { token, jwk } = await makeAccessToken(claims);
  const inner = globalThis.fetch;
  globalThis.fetch = mock(async (input: string | URL | Request) =>
    String(input).endsWith('/cdn-cgi/access/certs') ? Response.json({ keys: [jwk] }) : inner(input),
  ) as unknown as typeof fetch;
  return token;
}

const goodClaims = { aud: ['aud-123'], iss: 'https://yukai.cloudflareaccess.com', exp: NOW / 1000 + 600, email: 'owner@example.com' };

test('admin refuses requests without a valid Access JWT, and when Access is not configured', async () => {
  expect((await handle(new Request(`${API}/admin`), env, NOW)).status).toBe(403);
  for (const claims of [{ ...goodClaims, aud: ['other'] }, { ...goodClaims, exp: NOW / 1000 - 1 }, { ...goodClaims, iss: 'https://evil.cloudflareaccess.com' }]) {
    resetAccessKeyCache();
    const token = await withAccess(claims);
    expect((await handle(new Request(`${API}/admin`, { headers: { 'cf-access-jwt-assertion': token } }), env, NOW)).status).toBe(403);
  }
  // The dev bypass only works on localhost
  env.DEV_ADMIN_EMAIL = 'dev@localhost';
  expect((await handle(new Request(`${API}/admin`), env, NOW)).status).toBe(403);
  expect((await handle(new Request('http://localhost:8787/admin'), env, NOW)).status).toBe(200);
});

test('admin: review queue, edit and approve, ban a source', async () => {
  const token = await withAccess(goodClaims);
  const auth = { 'cf-access-jwt-assertion': token };
  const { body } = await submit({ ...stopReport, note: '<script>alert(1)</script>' });
  const spam = await submit(stopReport, { 'cf-connecting-ip': '192.0.2.99' });
  await submit(stopReport, { 'cf-connecting-ip': '192.0.2.99' });

  const page = await handle(new Request(`${API}/admin`, { headers: auth }), env, NOW);
  expect(page.status).toBe(200);
  expect(page.headers.get('content-security-policy')).toContain("default-src 'none'");
  // no-referrer would make browsers send `Origin: null` on the dashboard's own form posts
  expect(page.headers.get('referrer-policy')).toBe('same-origin');
  const html = await page.text();
  expect(html).toContain('待審核 3');
  expect(html).not.toContain('<script>alert');
  expect(html).toContain('&#60;script&#62;');

  const form = (fields: Record<string, string>, origin = API) =>
    new Request(`${API}/admin/reports/${body.id}`, { method: 'POST', headers: { ...auth, origin }, body: new URLSearchParams(fields) });
  // Cross-site posts are refused even with the Access JWT
  expect((await handle(form({ action: 'approve', note: 'x' }, 'https://evil.example'), env, NOW)).status).toBe(403);
  // A localhost origin is only accepted with the dev bypass on (production never sets it)
  expect((await handle(form({ action: 'approve', note: 'x' }, 'http://localhost:8787'), env, NOW)).status).toBe(403);

  const approved = await handle(form({ action: 'approve', note: '保麗龍要另外交', mixed: 'no', bags: '' }), env, NOW);
  expect(approved.status).toBe(303);
  expect(env.DB.raw.query('SELECT status, note, bags, source_hash FROM reports WHERE id = ?').get(body.id!)).toEqual({
    status: 'approved',
    note: '保麗龍要另外交',
    bags: null,
    source_hash: null,
  });

  const ban = new Request(`${API}/admin/reports/${spam.body.id}`, { method: 'POST', headers: { ...auth, origin: API }, body: new URLSearchParams({ action: 'ban' }) });
  expect((await handle(ban, env, NOW)).status).toBe(303);
  expect(env.DB.raw.query("SELECT COUNT(*) AS n FROM reports WHERE status = 'rejected'").get()).toEqual({ n: 2 });
  // The banned source can't send more today
  expect((await submit(stopReport, { 'cf-connecting-ip': '192.0.2.99' })).res.status).toBe(429);
});
