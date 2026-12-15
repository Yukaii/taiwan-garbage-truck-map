import type { Env } from './env';

export const DAY_MS = 86_400_000;

/** Calendar day in Taiwan time (UTC+8), YYYY-MM-DD: the unit for source hashes, votes and bans. */
export function taipeiDay(now: number): string {
  return new Date(now + 8 * 3600_000).toISOString().slice(0, 10);
}

export function json(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

/** CORS headers for the site's origins; none for anything else, so browsers on other sites are refused. */
export function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('origin');
  const allowed = env.ALLOWED_ORIGINS.split(',').map(value => value.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'Origin',
  };
}

const encoder = new TextEncoder();

/**
 * A visitor's code for today: an HMAC of the Taiwan date, IP and User-Agent under a secret kept on
 * the server. It changes daily and can't be turned back into the IP; it is stored only to rate-limit,
 * dedupe votes and ban for the day, and cleared from reports once they are reviewed.
 */
export async function sourceHash(request: Request, env: Env, now: number): Promise<string> {
  const ip = request.headers.get('cf-connecting-ip') ?? '';
  const ua = request.headers.get('user-agent') ?? '';
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.HASH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(`${taipeiDay(now)}|${ip}|${ua}`)));
  return [...mac.slice(0, 8)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function newId(): string {
  return crypto.randomUUID().replaceAll('-', '').slice(0, 16);
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
}

export async function verifyTurnstile(token: unknown, secret: string, ip: string | null): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const outcome = (await res.json()) as { success?: boolean };
    return outcome.success === true;
  } catch {
    return false;
  }
}
