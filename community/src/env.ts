/**
 * The bindings this Worker uses, typed by hand (only what the code calls) so the package needs no
 * runtime types and tests can stand in a `bun:sqlite` database for D1 (test/d1.ts).
 */

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  meta: { changes: number };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}

export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  DB: D1Database;
  SUBMIT_LIMIT?: RateLimiter;
  TURNSTILE_SECRET: string;
  HASH_SECRET: string;
  /** Comma-separated origins allowed to call the public API (the site, plus localhost in dev) */
  ALLOWED_ORIGINS: string;
  SITE_URL: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Development only: skips Cloudflare Access for requests to localhost */
  DEV_ADMIN_EMAIL?: string;
}

/** Workers' edge cache (absent under `bun test`) */
export function edgeCache(): Cache | null {
  const store = (globalThis as { caches?: { default?: Cache } }).caches;
  return store?.default ?? null;
}
