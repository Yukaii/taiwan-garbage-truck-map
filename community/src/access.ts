import type { Env } from './env';

/**
 * Cloudflare Access guards /admin: it signs in the owner before the request reaches the Worker and
 * adds a signed JWT (`Cf-Access-Jwt-Assertion`). The Worker checks that JWT itself as well, so a
 * request that reaches it some other way (workers.dev, a misconfigured route) is still refused.
 * https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
 */

interface Jwk extends JsonWebKey {
  kid?: string;
}

let keyCache: { team: string; keys: Jwk[]; fetchedAt: number } | null = null;
const KEY_TTL = 3600_000;

async function accessKeys(team: string, now: number, refresh = false): Promise<Jwk[]> {
  if (!refresh && keyCache?.team === team && now - keyCache.fetchedAt < KEY_TTL) return keyCache.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) return [];
  const { keys } = (await res.json()) as { keys?: Jwk[] };
  keyCache = { team, keys: keys ?? [], fetchedAt: now };
  return keyCache.keys;
}

function base64UrlDecode(part: string): Uint8Array<ArrayBuffer> {
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), char => char.charCodeAt(0));
}

const decodeJson = (part: string) => JSON.parse(new TextDecoder().decode(base64UrlDecode(part)));

/** The signed-in email when the request carries a valid Access JWT for this application, else null. */
export async function verifyAccessJwt(token: string | null, env: Env, now: number): Promise<string | null> {
  const team = env.ACCESS_TEAM_DOMAIN;
  const aud = env.ACCESS_AUD;
  // Not configured: refuse everyone rather than let everyone in
  if (!token || !team || !aud) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string];
  try {
    const header = decodeJson(headerPart) as { alg?: string; kid?: string };
    if (header.alg !== 'RS256' || !header.kid) return null;
    let jwk = (await accessKeys(team, now)).find(key => key.kid === header.kid);
    // Access rotates its keys; a new kid means fetch them again once
    if (!jwk) jwk = (await accessKeys(team, now, true)).find(key => key.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64UrlDecode(signaturePart),
      new TextEncoder().encode(`${headerPart}.${payloadPart}`),
    );
    if (!valid) return null;
    const payload = decodeJson(payloadPart) as { aud?: string | string[]; exp?: number; nbf?: number; iss?: string; email?: string };
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audiences.includes(aud)) return null;
    if (payload.iss !== `https://${team}`) return null;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= now) return null;
    if (typeof payload.nbf === 'number' && payload.nbf * 1000 > now + 60_000) return null;
    return typeof payload.email === 'string' ? payload.email : null;
  } catch {
    return null;
  }
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '::1']);

/**
 * Access's JWT, or in local development the dev email: DEV_ADMIN_EMAIL set (only in .dev.vars) and the
 * request from this machine. `wrangler dev` rewrites the URL to the production host, so the client IP
 * decides; on Cloudflare's edge it is the visitor's real address, never loopback.
 */
export async function adminEmail(request: Request, env: Env, now: number): Promise<string | null> {
  const local = LOOPBACK.has(new URL(request.url).hostname) || LOOPBACK.has(request.headers.get('cf-connecting-ip') ?? '');
  if (env.DEV_ADMIN_EMAIL && local) return env.DEV_ADMIN_EMAIL;
  return verifyAccessJwt(request.headers.get('cf-access-jwt-assertion'), env, now);
}

export function resetAccessKeyCache(): void {
  keyCache = null;
}
