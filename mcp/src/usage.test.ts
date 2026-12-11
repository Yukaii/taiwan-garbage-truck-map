import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { stablePointId } from '../../src/cities/pointId';
import { POST } from '../handler';
import { resetBinCacheForTests } from './bins';
import { resetCacheForTests } from './data';
import { callerAddress, classifyClient, clientLabel, eventsFor, FIXED_CLIENT_ID, taipeiDay, TOOL_RESULT_KEYS, usageEvent, visitorId } from './usage';

const call = (name: string, args: unknown, reply: unknown, extra: { userAgent?: string | null; meta?: unknown } = {}) =>
  eventsFor({
    requestBody: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args, _meta: extra.meta } }),
    responseBody: `event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: 1, ...(reply as object) })}\n\n`,
    userAgent: extra.userAgent ?? null,
    durationMs: 12.4,
    serverVersion: '1.2.3',
  })[0]!;
const rows = (key: string, list: unknown[]) => ({ result: { content: [], structuredContent: { [key]: list } } });

describe('usage events', () => {
  test('only allowlisted fields survive', () => {
    const event = usageEvent('mcp_tool_call', {
      tool: 'find_nearby_points',
      city: 'taipei',
      outcome: 'ok',
      lat: 25.0339,
      lng: 121.5645,
      query: '安和路一段',
      pointId: 'taipei-secret',
      ip: '203.0.113.9',
      error: 'boom 安和路',
    });
    expect(event.params).toEqual({ tool: 'find_nearby_points', city: 'taipei', outcome: 'ok' });
  });

  test('allowlisted fields cannot smuggle free text either', () => {
    const home = '台北市安和路一段 25.0339,121.5645';
    const { params } = usageEvent('mcp_tool_call', {
      tool: home, city: home, outcome: home, result_count: home, duration_ms: Number.NaN, client: home, client_name: home, client_version: home, server_version: home,
    });
    expect(params).toEqual({ tool: 'unknown', city: 'unknown', outcome: 'unknown', client: 'unknown', client_name: 'none' });
  });

  test('call arguments, results and error text never reach an event', () => {
    const secrets = { lat: 25.0339, lng: 121.5645, query: 'SECRETROAD', pointId: 'taipei-SECRETID', city: 'SECRETCITY' };
    const events = [
      call('find_nearby_points', secrets, rows('points', [{ id: 'taipei-SECRETID', latitude: 25.0339, location: 'SECRETROAD' }])),
      call('search_points', secrets, { result: { isError: true, content: [{ type: 'text', text: 'SECRETROAD at 25.0339' }] } }),
      call('SECRETTOOL', secrets, { error: { code: -32602, message: 'Tool SECRETTOOL not found' } }),
    ];
    expect(JSON.stringify(events)).not.toMatch(/secret|25\.0339|121\.5645/i);
  });

  test('outcomes and result counts', () => {
    expect(call('search_points', { city: 'taipei' }, rows('points', [{}, {}])).params).toMatchObject({ outcome: 'ok', result_count: 2, duration_ms: 12, server_version: '1.2.3' });
    expect(call('search_points', { city: 'taipei' }, rows('points', [])).params).toMatchObject({ outcome: 'empty', result_count: 0 });
    expect(call('search_points', { city: 'taipei' }, { result: { isError: true, content: [] } }).params).toMatchObject({ outcome: 'error' });
    expect(call('nope', {}, { error: { code: -32602, message: 'x' } }).params).toMatchObject({ tool: 'unknown', outcome: 'error' });
    expect(call('constructor', {}, {}).params).toMatchObject({ tool: 'unknown', outcome: 'error' });
  });

  test('city comes from the argument, the point id, the nearest result or the tool', () => {
    const city = (...args: Parameters<typeof call>) => call(...args).params.city;
    expect(city('search_points', { city: 'tainan' }, rows('points', []))).toBe('tainan');
    expect(city('get_schedule', { pointId: 'new-taipei-abc' }, rows('routeStops', []))).toBe('new-taipei');
    expect(city('find_nearby_points', {}, rows('points', [{ id: 'keelung-1' }, { id: 'taipei-1' }]))).toBe('keelung');
    expect(city('find_street_bins', {}, rows('bins', [{}]))).toBe('taipei');
    expect(city('find_street_bins', {}, rows('bins', []))).toBe('unknown');
  });

  test('other methods and unreadable bodies record nothing', () => {
    const base = { responseBody: '', userAgent: null, durationMs: 1, serverVersion: '1.0.0' };
    expect(eventsFor({ ...base, requestBody: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' })).toEqual([]);
    expect(eventsFor({ ...base, requestBody: 'not json' })).toEqual([]);
    expect(eventsFor({ ...base, requestBody: 'null' })).toEqual([]);
  });
});

describe('clients', () => {
  const family = (name: unknown, ua: string | null = null) => classifyClient(name, ua).client;

  test('known families, by name first and then User-Agent', () => {
    expect(family('claude-ai')).toBe('claude');
    expect(family('claude-ai (via mcp-remote 0.1.18)')).toBe('claude');
    expect(family(undefined, 'openai-mcp/1.0.0')).toBe('chatgpt');
    expect(family('mcp', 'openai-mcp/1.0.0')).toBe('chatgpt');
    expect(family('Visual Studio Code')).toBe('vscode');
    expect(family(undefined, 'Mozilla/5.0 (compatible; FooBot/2.1; +https://foo.example)')).toBe('scanner');
    expect(family(undefined, 'python-httpx/0.28.1')).toBe('library');
    expect(family(undefined, 'Mozilla/5.0 (Macintosh) Safari/605')).toBe('browser');
  });

  test('a new client stays unknown but recognisable', () => {
    expect(classifyClient('Brand New Agent', 'node')).toEqual({ client: 'unknown', client_name: 'brand-new-agent' });
    expect(classifyClient(undefined, 'NewAgent/3.2 (linux)')).toEqual({ client: 'unknown', client_name: 'newagent' });
    expect(classifyClient(undefined, null)).toEqual({ client: 'unknown', client_name: 'none' });
  });

  test('labels are bounded and drop addresses, numbers and ids', () => {
    expect(clientLabel('someone@example.com')).toBe('');
    expect(clientLabel('agent 203.0.113.9')).toBe('agent');
    expect(clientLabel('agent 25.0339,121.5645 x')).toBe('agent-#-#-x');
    expect(clientLabel('agent-3f2a9c1e-77aa-4b1c-9d55-0c8e1f2a3b4c')).not.toContain('3f2a');
    expect(clientLabel('x'.repeat(500))).toHaveLength(40);
    expect(clientLabel(42)).toBe('');
  });

  test('clientInfo sent with the request itself is used', () => {
    const meta = { 'io.modelcontextprotocol/clientInfo': { name: 'cursor-vscode', version: '1.9.0-beta' } };
    expect(call('list_cities', {}, rows('cities', [{}]), { meta, userAgent: 'node' }).params).toMatchObject({ client: 'cursor', client_version: '1.9.0' });
  });
});

describe('visitor IDs', () => {
  const day = 20_800;

  test('same caller on the same day keeps one ID; another address, agent, day or key gives another', async () => {
    const id = await visitorId('key', '203.0.113.9', 'Claude-User/1.0', day);
    expect(id).toMatch(/^[0-9a-f]{5}\.20800$/);
    expect(await visitorId('key', '203.0.113.9', 'Claude-User/1.0', day)).toBe(id);
    const others = await Promise.all([
      visitorId('key', '203.0.113.10', 'Claude-User/1.0', day),
      visitorId('key', '203.0.113.9', 'Cursor/1.0', day),
      visitorId('key', '203.0.113.9', 'Claude-User/1.0', day + 1),
      visitorId('other', '203.0.113.9', 'Claude-User/1.0', day),
    ]);
    for (const other of others) expect(other).not.toBe(id);
  });

  test('IDs carry no part of the address and spread over the buckets', async () => {
    const ids = await Promise.all(Array.from({ length: 200 }, (_, i) => visitorId('key', `198.51.100.${i}`, null, day)));
    expect(new Set(ids).size).toBeGreaterThan(195);
    expect(ids.join(' ')).not.toContain('198.51');
  });

  test('the day turns over at Taipei midnight', () => {
    expect(taipeiDay(Date.parse('2026-12-10T15:59:59Z'))).toBe(taipeiDay(Date.parse('2026-12-10T00:00:00+08:00')));
    expect(taipeiDay(Date.parse('2026-12-10T16:00:00Z'))).toBe(taipeiDay(Date.parse('2026-12-10T15:59:59Z')) + 1);
  });

  test('address comes from Vercel\'s headers', () => {
    expect(callerAddress(new Headers({ 'x-real-ip': '203.0.113.9', 'x-forwarded-for': '198.51.100.1' }))).toBe('203.0.113.9');
    expect(callerAddress(new Headers({ 'x-forwarded-for': '198.51.100.1, 10.0.0.1' }))).toBe('198.51.100.1');
    expect(callerAddress(new Headers())).toBe('');
  });
});

describe('through the handler', () => {
  const realFetch = globalThis.fetch;
  const contextKey = Symbol.for('@vercel/request-context');
  const globals = globalThis as unknown as Record<symbol, unknown>;
  let background: Promise<unknown>[] = [];
  let sent: Array<{ url: string; body: { client_id: string; events: Array<{ name: string; params: Record<string, unknown> }> } }> = [];
  let sink: (init?: RequestInit) => Promise<Response>;

  beforeEach(() => {
    background = [];
    sent = [];
    sink = async () => new Response(null, { status: 204 });
    resetCacheForTests();
    resetBinCacheForTests();
    process.env.GA_MCP_MEASUREMENT_ID = 'G-TEST';
    process.env.GA_MCP_API_SECRET = 'shh';
    process.env.GA_MCP_ID_SECRET = 'pepper';
    delete process.env.VERCEL_ENV;
    globals[contextKey] = { get: () => ({ waitUntil: (p: Promise<unknown>) => background.push(p) }) };
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.startsWith('https://www.google-analytics.com/')) {
        sent.push({ url, body: JSON.parse(String(init?.body)) });
        return sink(init);
      }
      return new Response('SECRET upstream text', { status: 503 });
    }) as typeof fetch;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    delete globals[contextKey];
    delete process.env.GA_MCP_MEASUREMENT_ID;
    delete process.env.GA_MCP_API_SECRET;
    delete process.env.GA_MCP_ID_SECRET;
    delete process.env.VERCEL_ENV;
  });

  const post = (method: string, params: unknown, headers: Record<string, string> = {}) =>
    POST(
      new Request('https://mcp.example/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-11-25', 'User-Agent': 'Claude-User/1.0', 'X-Forwarded-For': '203.0.113.9', ...headers },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      }),
    );
  const events = async () => {
    await Promise.all(background);
    return sent.flatMap(s => s.body.events);
  };

  test('tool table matches the registered tools', async () => {
    const text = await (await post('tools/list', {})).text();
    const body = JSON.parse(text.includes('data: ') ? text.split('\n').find(l => l.startsWith('data: '))!.slice(6) : text);
    const tools = body.result.tools as Array<{ name: string; outputSchema: { properties: object } }>;
    expect(tools.map(t => t.name).sort()).toEqual(Object.keys(TOOL_RESULT_KEYS).sort());
    for (const t of tools) expect(Object.keys(t.outputSchema.properties)).toContain(TOOL_RESULT_KEYS[t.name]!);
    expect(await events()).toEqual([]);
  });

  test('records initialize and a successful call', async () => {
    await post('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'claude-ai', version: '0.1.0' } });
    await post('tools/call', { name: 'list_cities', arguments: {} });
    const [init, tool] = await events();
    expect(init).toMatchObject({ name: 'mcp_initialize', params: { client: 'claude', client_name: 'claude-ai', client_version: '0.1.0' } });
    expect(tool).toMatchObject({ name: 'mcp_tool_call', params: { tool: 'list_cities', outcome: 'ok', client: 'claude', client_name: 'claude-user' } });
    expect(sent[0]!.url).toContain('measurement_id=G-TEST');
    expect(new Set(sent.map(s => s.body.client_id)).size).toBe(1);
  });

  test('callers get their own daily ID, which holds no address', async () => {
    await post('tools/call', { name: 'list_cities', arguments: {} });
    await post('tools/call', { name: 'list_cities', arguments: {} });
    await post('tools/call', { name: 'list_cities', arguments: {} }, { 'X-Forwarded-For': '198.51.100.7' });
    await events();
    const ids = sent.map(s => s.body.client_id);
    expect(ids[0]).toBe(await visitorId('pepper', '203.0.113.9', 'Claude-User/1.0', taipeiDay()));
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
    expect(sent[0]!.body.events[0]!.params.session_id).toBe(String(taipeiDay()));
    expect(JSON.stringify(sent)).not.toMatch(/203\.0|198\.51/);
  });

  test('without GA_MCP_ID_SECRET every caller shares the fixed ID', async () => {
    delete process.env.GA_MCP_ID_SECRET;
    await post('tools/call', { name: 'list_cities', arguments: {} });
    await post('tools/call', { name: 'list_cities', arguments: {} }, { 'X-Forwarded-For': '198.51.100.7' });
    await events();
    expect(sent.map(s => s.body.client_id)).toEqual([FIXED_CLIENT_ID, FIXED_CLIENT_ID]);
  });

  test('get_schedule links the target stop once, tagged, and the event carries only its city', async () => {
    const stop = { 行政區: '士林區', 里別: '天壽里', 路線: '天母-1', 車次: '第1車', 抵達時間: '1630', 離開時間: '1640', 地點: 'SECRETROAD 48', 經度: '121.525', 緯度: '25.11836' };
    const analytics = globalThis.fetch;
    globalThis.fetch = (async (input: string, init?: RequestInit) =>
      String(input).includes('google-analytics') ? analytics(input, init) : Response.json({ result: { results: [stop] } })) as typeof fetch;
    const pointId = stablePointId('taipei', stop.路線, stop.車次, stop.地點);
    const text = await (await post('tools/call', { name: 'get_schedule', arguments: { pointId } })).text();
    const links = new Set(text.match(/https:\/\/garbage\.yukai\.dev\/\?[^"\\\s]+/g));
    expect([...links]).toEqual([`https://garbage.yukai.dev/?point=${pointId}&lat=25.118360&lng=121.525000&zoom=17&utm_source=mcp&utm_medium=referral&utm_campaign=get_schedule`]);
    const [event] = await events();
    expect(event!.params).toMatchObject({ tool: 'get_schedule', city: 'taipei', outcome: 'ok', result_count: 1 });
    expect(JSON.stringify(sent)).not.toMatch(new RegExp(`SECRET|${pointId}|121\\.525`));
  });

  test('counts errors the SDK raises before a handler runs, without their text', async () => {
    await post('tools/call', { name: 'find_nearby_points', arguments: { lat: 99.1234, lng: 121.5645 } });
    await post('tools/call', { name: 'SECRETTOOL', arguments: {} });
    await post('tools/call', { name: 'find_street_bins', arguments: { lat: 25.0339, lng: 121.5645 } }); // upstream 503
    const all = await events();
    expect(all.map(e => [e.params.tool, e.params.outcome])).toEqual(expect.arrayContaining([['find_nearby_points', 'error'], ['unknown', 'error'], ['find_street_bins', 'error']]));
    expect(all).toHaveLength(3);
    expect(JSON.stringify(sent)).not.toMatch(/SECRET|99\.1234|121\.5645|25\.0339|203\.0/);
  });

  test('does nothing when a variable is missing or on a preview deployment', async () => {
    delete process.env.GA_MCP_API_SECRET;
    expect((await post('tools/call', { name: 'list_cities', arguments: {} })).status).toBe(200);
    process.env.GA_MCP_API_SECRET = 'shh';
    process.env.VERCEL_ENV = 'preview';
    expect((await post('tools/call', { name: 'list_cities', arguments: {} })).status).toBe(200);
    expect(background).toEqual([]);
    expect(sent).toEqual([]);
  });

  test('a failing sink leaves the response intact and logs no details', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {});
    sink = async () => {
      throw new Error('SECRET url');
    };
    const response = await post('tools/call', { name: 'list_cities', arguments: {} });
    expect(await response.text()).toContain('supported cities');
    await Promise.all(background);
    expect(warn.mock.calls).toEqual([['usage event not recorded']]);
    warn.mockRestore();
  });

  test('a hanging sink neither delays the response nor outlives its timeout', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {});
    sink = init => new Promise((_, reject) => init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason)));
    const started = performance.now();
    expect(await (await post('tools/call', { name: 'list_cities', arguments: {} })).text()).toContain('supported cities');
    expect(performance.now() - started).toBeLessThan(1_000);
    await Promise.all(background);
    expect(performance.now() - started).toBeLessThan(4_000);
    warn.mockRestore();
  });
});
