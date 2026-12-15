import { adminEmail } from './access';
import { handleAdminAction, renderDashboard } from './admin';
import type { Env } from './env';
import { cleanup, handleList, handleSubmit, handleVote } from './public';
import { corsHeaders, json } from './util';

/**
 * Community API for garbage.yukai.dev.
 *
 *   GET  /v1/community/:city        approved stop notes and places for a city (cached 5 min)
 *   POST /v1/reports                a new report (Turnstile + rate limits), held for review
 *   POST /v1/reports/:id/vote       "still true" / "no longer true" on a published report
 *   GET  /admin, POST /admin/...    review dashboard, behind Cloudflare Access
 */
export async function handle(request: Request, env: Env, now = Date.now()): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/admin' || path.startsWith('/admin/')) {
    const email = await adminEmail(request, env, now);
    if (!email) return new Response('Forbidden', { status: 403 });
    if (path === '/admin' && request.method === 'GET') return renderDashboard(request, env, email, now);
    const action = path.match(/^\/admin\/reports\/([\w-]{1,40})$/);
    if (action && request.method === 'POST') return handleAdminAction(request, env, action[1]!, now);
    return new Response('Not found', { status: 404 });
  }

  const cors = corsHeaders(request, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

  const list = path.match(/^\/v1\/community\/([a-z-]{1,20})$/);
  if (list && request.method === 'GET') return handleList(request, env, list[1]!, now, cors);

  if (request.method === 'POST') {
    // Writes only from the site itself: a browser on another origin gets no CORS headers anyway,
    // and this also turns away plain form posts
    if (!cors['access-control-allow-origin']) return json({ error: 'origin' }, 403);
    if (path === '/v1/reports') return handleSubmit(request, env, now, cors);
    const vote = path.match(/^\/v1\/reports\/([\w-]{1,40})\/vote$/);
    if (vote) return handleVote(request, env, vote[1]!, now, cors);
  }

  if (path === '/') return new Response('garbage.yukai.dev community API\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  return json({ error: 'not_found' }, 404, cors);
}

export default {
  fetch: (request: Request, env: Env) => handle(request, env),
  scheduled: (_event: unknown, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) => {
    ctx.waitUntil(cleanup(env, Date.now()));
  },
};
