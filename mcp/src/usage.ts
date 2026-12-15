import { waitUntil } from '@vercel/functions';
import { cityRegistry } from '../../src/cities/cityRegistry';
import { cityOfPointId } from './data';

/**
 * Anonymous usage statistics: one small event per `tools/call` and per `initialize`, sent to a
 * GA4 property of its own (never the website's) with the Measurement Protocol.
 *
 * People ask this server about their home address, so an event is built only from the fields in
 * FIELDS, each checked against a closed list or reduced to a bounded form. Coordinates, search
 * text, point IDs, IP addresses and error messages never enter an event.
 *
 * It watches requests from outside the MCP SDK because the SDK answers unknown tools and invalid
 * arguments itself, without calling the tool's handler.
 */

/** Each tool and the array in its `structuredContent` that holds the results. Keep in step with registerTools. */
export const TOOL_RESULT_KEYS: Record<string, string> = {
  list_cities: 'cities',
  find_nearby_points: 'points',
  search_points: 'points',
  get_schedule: 'routeStops',
  get_live_trucks: 'trucks',
  find_street_bins: 'bins',
  find_dropoff_sites: 'sites',
};

/** Tools that only know Taipei; their rows carry no city of their own. */
const TAIPEI_ONLY = new Set(['find_street_bins', 'find_dropoff_sites']);

// First match wins: "claude-ai (via mcp-remote 0.1.0)" is Claude, "Cursor/1.0 (... Chrome ...)" is Cursor.
const NAMED_CLIENTS: Array<[family: string, pattern: RegExp]> = [
  ['claude', /claude|anthropic/i],
  ['chatgpt', /openai|chatgpt/i],
  ['gemini', /gemini/i],
  ['copilot', /copilot/i],
  ['perplexity', /perplexity/i],
  ['cursor', /cursor/i],
  ['vscode', /visual studio code|vscode/i],
  ['windsurf', /windsurf/i],
  ['inspector', /mcp-?inspector|inspector-client/i],
  ['scanner', /smithery|glama|pulsemcp|registry|crawler|spider|scanner|uptime|monitor|probe|[a-z]bot\b/i],
  ['mcp-remote', /mcp-remote/i],
];
/** Only says what the HTTP request was made with, so it's used when the client gives no name. */
const GENERIC_AGENTS: typeof NAMED_CLIENTS = [
  ['library', /^(node|undici|bun|deno|axios|curl|wget|okhttp|go-http-client|python|aiohttp|java|ruby|reqwest|postman)/i],
  ['browser', /^mozilla\//i],
];
const CLIENT_FAMILIES = new Set([...NAMED_CLIENTS, ...GENERIC_AGENTS].map(([family]) => family));

const family = (list: typeof NAMED_CLIENTS, text: string) => list.find(([, pattern]) => pattern.test(text))?.[0];

/** A client's self-reported name as a short label: no addresses, numbers or IDs, so it stays readable and bounded. */
export function clientLabel(raw: unknown): string {
  if (typeof raw !== 'string' || raw.includes('@') || raw.includes('://')) return '';
  return raw
    .slice(0, 200)
    .toLowerCase()
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/\b(?=[a-z-]*\d)[0-9a-f-]{8,}\b/g, '#') // hex IDs, UUIDs
    .replace(/\d[\d.]*\d/g, '#') // versions, IPs, phone numbers, coordinates
    .replace(/[^a-z0-9#._-]+/g, '-')
    .replace(/^[-._#]+|[-._#]+$/g, '')
    .slice(0, 40);
}

/** The product name in a User-Agent: "openai-mcp/1.0.0" → "openai-mcp", "Mozilla/5.0 (compatible; FooBot/2)" → "foobot". */
function agentLabel(userAgent: string): string {
  return clientLabel((/compatible;\s*([^/;)\s]+)/i.exec(userAgent) ?? /^([^/\s(]+)/.exec(userAgent))?.[1]);
}

/** `name` comes from clientInfo, which the client only has to send with `initialize`; most tool calls have just a User-Agent. */
export function classifyClient(name: unknown, userAgent: string | null): { client: string; client_name: string } {
  const ua = (userAgent ?? '').slice(0, 500);
  const label = clientLabel(name);
  const known = family(NAMED_CLIENTS, typeof name === 'string' ? name.slice(0, 200) : '') ?? family(NAMED_CLIENTS, ua);
  // A named but unfamiliar client stays "unknown" so that new ones stand out; client_name says which
  return { client: known ?? (label ? undefined : family(GENERIC_AGENTS, ua)) ?? 'unknown', client_name: label || agentLabel(ua) || 'none' };
}

const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined);
const oneOf = (allowed: (value: string) => boolean) => (value: unknown) => (typeof value === 'string' && allowed(value) ? value : 'unknown');
const version = (value: unknown) => (typeof value === 'string' ? /^v?(\d{1,4}(?:\.\d{1,4}){0,2})(?![\d.])/.exec(value)?.[1] : undefined);
const isCity = (value: string) => (cityRegistry.getCityIds() as string[]).includes(value);

/** The allowlist: an event can hold these fields and nothing else, each passed through its check. */
const FIELDS = {
  tool: oneOf(value => Object.hasOwn(TOOL_RESULT_KEYS, value)),
  city: oneOf(isCity),
  outcome: oneOf(value => ['ok', 'empty', 'error'].includes(value)),
  result_count: count,
  duration_ms: count,
  client: oneOf(value => CLIENT_FAMILIES.has(value)),
  client_name: (value: unknown) => clientLabel(value) || 'none',
  client_version: version,
  server_version: version,
} satisfies Record<string, (value: unknown) => string | number | undefined>;

type Field = keyof typeof FIELDS;
export interface UsageEvent {
  name: 'mcp_tool_call' | 'mcp_initialize';
  params: Partial<Record<Field, string | number>>;
}

/** Keep only allowlisted fields that pass their check. Whatever else is passed in is dropped. */
export function usageEvent(name: UsageEvent['name'], input: Record<string, unknown>): UsageEvent {
  const params: UsageEvent['params'] = {};
  for (const [field, check] of Object.entries(FIELDS) as Array<[Field, (value: unknown) => string | number | undefined]>) {
    if (!Object.hasOwn(input, field)) continue;
    const value = check(input[field]);
    if (value !== undefined) params[field] = value;
  }
  return { name, params };
}

type Json = Record<string, unknown>;
const asObject = (value: unknown): Json => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {});

function parseJson(text: string): Json[] {
  try {
    const body: unknown = JSON.parse(text);
    return (Array.isArray(body) ? body : [body]).map(asObject);
  } catch {
    return [];
  }
}

/** JSON-RPC messages in a response body, which is either JSON or an SSE stream of `data:` lines. */
function responseMessages(text: string): Json[] {
  const body = text.trimStart();
  if (body.startsWith('{') || body.startsWith('[')) return parseJson(body);
  return body.split('\n').filter(line => line.startsWith('data:')).flatMap(line => parseJson(line.slice(5)));
}

function cityOf(tool: string, args: Json, rows: unknown[]): string | undefined {
  if (typeof args.city === 'string') return args.city;
  if (typeof args.pointId === 'string') return cityOfPointId(args.pointId);
  if (rows.length === 0) return undefined;
  if (TAIPEI_ONLY.has(tool)) return 'taipei';
  // A nearby search may span cities: the nearest stop's is the one being asked about
  const id = asObject(rows[0]).id;
  return typeof id === 'string' ? cityOfPointId(id) : undefined;
}

export interface Exchange {
  requestBody: string;
  responseBody: string;
  userAgent: string | null;
  durationMs: number;
  serverVersion: string;
}

/** The usage events for one HTTP exchange: none for `tools/list`, pings and notifications. */
export function eventsFor({ requestBody, responseBody, userAgent, durationMs, serverVersion }: Exchange): UsageEvent[] {
  const replies = responseMessages(responseBody);
  return parseJson(requestBody).flatMap(message => {
    const params = asObject(message.params);
    if (message.method === 'initialize') {
      const info = asObject(params.clientInfo);
      return usageEvent('mcp_initialize', { ...classifyClient(info.name, userAgent), client_version: info.version, server_version: serverVersion });
    }
    if (message.method !== 'tools/call') return [];

    const tool = typeof params.name === 'string' && Object.hasOwn(TOOL_RESULT_KEYS, params.name) ? params.name : 'unknown';
    const reply = replies.find(r => r.id === message.id);
    const result = asObject(reply?.result);
    const list = asObject(result.structuredContent)[TOOL_RESULT_KEYS[tool] ?? ''];
    const rows = Array.isArray(list) ? list : [];
    // A missing reply, a JSON-RPC error (unknown tool) and an isError result (bad arguments, upstream down) all count
    const failed = !reply?.result || result.isError === true;
    // Protocol versions without a handshake send clientInfo with every request
    const info = asObject(asObject(params._meta)['io.modelcontextprotocol/clientInfo']);
    return usageEvent('mcp_tool_call', {
      tool,
      city: cityOf(tool, asObject(params.arguments), rows),
      outcome: failed ? 'error' : rows.length ? 'ok' : 'empty',
      result_count: rows.length,
      duration_ms: durationMs,
      ...classifyClient(info.name, userAgent),
      client_version: info.version,
      server_version: serverVersion,
    });
  });
}

const DELIVERY_TIMEOUT_MS = 2_000;
const TAIPEI_OFFSET_MS = 8 * 3_600_000; // Taiwan keeps no daylight saving
/** Bits kept from the hash: ~1M IDs a day, so a few hundred callers rarely collide, while each ID stands for thousands of IP addresses. */
const VISITOR_BITS = 20;
/** Used when GA_MCP_ID_SECRET is unset: every event then counts as one user, as before. */
export const FIXED_CLIENT_ID = 'mcp.server';

/** Days since the epoch in Taiwan time, so IDs and sessions turn over at local midnight. */
export const taipeiDay = (now = Date.now()) => Math.floor((now + TAIPEI_OFFSET_MS) / 86_400_000);

/** The caller's address as Vercel reports it; the request never stores or forwards it. */
export function callerAddress(headers: Headers): string {
  return (headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0] ?? '').trim();
}

/**
 * A daily pseudonymous ID so GA can count distinct callers: a keyed hash of the day, address and
 * User-Agent, cut to VISITOR_BITS. It can't be turned back into an address (many share each ID, and
 * the key never leaves the server) and a new day gives a new ID, so callers aren't followed across days.
 */
export async function visitorId(secret: string, address: string, userAgent: string | null, day: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new DataView(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${day}\n${address}\n${userAgent ?? ''}`)));
  const bucket = mac.getUint32(0) >>> (32 - VISITOR_BITS);
  return `${bucket.toString(16).padStart(VISITOR_BITS / 4, '0')}.${day}`;
}

/** The GA4 endpoint, or undefined (recording off) unless both variables are set; previews never report. */
function collectUrl(env = process.env): string | undefined {
  const { GA_MCP_MEASUREMENT_ID: id, GA_MCP_API_SECRET: secret, VERCEL_ENV } = env;
  if (!id || !secret || (VERCEL_ENV && VERCEL_ENV !== 'production')) return undefined;
  return `https://www.google-analytics.com/mp/collect?${new URLSearchParams({ measurement_id: id, api_secret: secret })}`;
}

async function deliver(url: string, clientId: string, day: number, events: UsageEvent[]): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // A daily pseudonym (see visitorId): users are distinct callers per day, a session is one caller's day
      client_id: clientId,
      events: events.map(({ name, params }) => ({
        name,
        // GA's own fields: without them events are missing from the Realtime report
        params: { ...params, session_id: String(day), engagement_time_msec: 1 },
      })),
    }),
    signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
  });
  await response.body?.cancel();
}

/**
 * Serve a request and record it afterwards. The response goes back untouched as soon as it exists;
 * reading the copy and sending the event happen in `waitUntil`, and any failure there is dropped.
 */
export async function withUsage(request: Request, serverVersion: string, serve: (request: Request) => Promise<Response>): Promise<Response> {
  const url = request.method === 'POST' ? collectUrl() : undefined;
  if (!url) return serve(request);

  const started = performance.now();
  const userAgent = request.headers.get('user-agent');
  const address = callerAddress(request.headers);
  const requestBody = request.clone().text();
  requestBody.catch(() => {});

  const record = async (copy?: Response) => {
    // Responses may stream, so the call has finished when the body has
    const responseBody = (await copy?.text()) ?? '';
    const durationMs = performance.now() - started;
    const events = eventsFor({ requestBody: await requestBody, responseBody, userAgent, durationMs, serverVersion });
    if (!events.length) return;
    const day = taipeiDay();
    const secret = process.env.GA_MCP_ID_SECRET;
    const clientId = secret ? await visitorId(secret, address, userAgent, day) : FIXED_CLIENT_ID;
    await deliver(url, clientId, day, events.slice(0, 25)); // GA4 takes 25 per request
  };
  const inBackground = (copy?: Response) => {
    try {
      // The reason is left out on purpose: it could quote the request
      waitUntil(record(copy).catch(() => console.warn('usage event not recorded')));
    } catch {
      // No way to run background work here: skip the event
    }
  };

  try {
    const response = await serve(request);
    inBackground(response.clone());
    return response;
  } catch (error) {
    inBackground();
    throw error;
  }
}
