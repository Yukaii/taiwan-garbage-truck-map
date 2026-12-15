import { cityRegistry } from '../../src/cities/cityRegistry';
import { describe, expect, test } from 'bun:test';
import { POST } from '../handler';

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
    expect(body.result.instructions).toContain(`all ${cityRegistry.getCityIds().length} Taiwan cities and counties`);
    for (const name of ['Taipei', 'Tainan', 'Kinmen', 'Matsu', 'list_cities']) expect(body.result.instructions).toContain(name);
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
