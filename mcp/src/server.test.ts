import { cityRegistry } from '../../src/cities/cityRegistry';
import { describe, expect, test } from 'bun:test';
import { POST } from '../handler';
import manifest from '../server.json';
import card from '../public/server-card.json';

async function rpc(method: string, params: Record<string, unknown> = {}) {
  const res = await POST(
    new Request('https://mcp.example/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2025-11-25',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
  );
  const raw = await res.text();
  const payload = raw.includes('data: ') ? raw.split('\n').find(l => l.startsWith('data: '))!.slice(6) : raw;
  return { status: res.status, body: JSON.parse(payload) };
}

describe('MCP handler', () => {
  test('initialize advertises every registered city in instructions', async () => {
    const { status, body } = await rpc('initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0' },
    });
    expect(status).toBe(200);
    expect(body.result.serverInfo).toMatchObject({ name: manifest.name, version: manifest.version });
    expect(card).toMatchObject({ name: manifest.name, version: manifest.version, description: manifest.description });
    expect(manifest.description.length).toBeLessThanOrEqual(100);
    expect(body.result.instructions).toContain(`all ${cityRegistry.getCityIds().length} Taiwan cities and counties`);
    for (const name of ['Taipei', 'Tainan', 'Kinmen', 'Matsu', 'list_cities']) expect(body.result.instructions).toContain(name);
  });

  test('the registry and landing page describe the current cities and tools', async () => {
    const publishers = manifest._meta['io.modelcontextprotocol.registry/publisher-provided'];
    expect(Object.keys(publishers)).toEqual([manifest.name]);
    const [meta] = Object.values(publishers);
    const cities = cityRegistry.getCityIds();
    expect(meta.cities).toEqual(cities);
    expect(manifest.description).toContain(String(cities.length));

    const { body } = await rpc('tools/list');
    const tools = body.result.tools.map((tool: { name: string }) => tool.name).sort();
    expect([...meta.tools].sort()).toEqual(tools);
    const html = await Bun.file(new URL('../public/index.html', import.meta.url)).text();
    const pageTools = [...html.matchAll(/<th><code>(\w+)<\/code><\/th>/g)].map(match => match[1]);
    expect(pageTools.sort()).toEqual(tools);
    expect(html.match(/<meta name="description" content="([^"]+)"/)?.[1]).toContain(String(cities.length));
  });

  test('list_cities returns compact text summary alongside structuredContent', async () => {
    const { status, body } = await rpc('tools/call', { name: 'list_cities', arguments: {} });
    expect(status).toBe(200);
    const { content, structuredContent } = body.result;
    const count = cityRegistry.getCityIds().length;
    expect(structuredContent.cities).toHaveLength(count);
    expect(content[0].text).toContain(`${count} supported cities`);
    expect(content[0].text).not.toContain('{"cities"');
  });

  test('find_nearby_points accepts the northernmost stops in Matsu', async () => {
    const { body } = await rpc('tools/list');
    const nearby = body.result.tools.find((tool: { name: string }) => tool.name === 'find_nearby_points');
    expect(nearby.inputSchema.properties.lat.maximum).toBeGreaterThanOrEqual(cityRegistry.getCityBounds('lienchiang').north);
    expect(nearby.inputSchema.properties.lng.minimum).toBeLessThanOrEqual(cityRegistry.getCityBounds('kinmen').west);
  });

  test('get_live_trucks rejects partial coordinates (lat without lng)', async () => {
    const { status, body } = await rpc('tools/call', {
      name: 'get_live_trucks',
      arguments: { city: 'taichung', lat: 24.16 },
    });
    expect(status).toBe(200);
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0].text).toContain('both lat and lng');
  });
});
