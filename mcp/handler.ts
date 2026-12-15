import { createMcpHandler } from 'mcp-handler';
import { registerTools } from './src/server';
import { withUsage } from './src/usage';

const SERVER_VERSION = '0.8.0';

const mcp = createMcpHandler(registerTools, {
  serverInfo: { name: 'dev.yukai/taiwan-garbage-truck-map', version: SERVER_VERSION },
  instructions:
    'Find garbage and recycling truck stops and schedules in all 22 Taiwan cities and counties, including Tainan, Kinmen and Matsu. Use list_cities for IDs and bounds. Ministry of Environment routes include only stops we could locate. Geocoded positions are approximate. ' +
    'Use find_nearby_points with coordinates or search_points with a district/road name, then get_schedule for a route. ' +
    'Use get_live_trucks for live GPS in New Taipei and Taichung only. Elsewhere, report scheduled times. In Taipei, use find_dropoff_sites for household waste and find_street_bins for small items of street litter. ' +
    'All times are Asia/Taipei.',
});

// MCP spec: validate Origin on HTTP transports. Native clients send none; browser
// clients must be explicitly allowed (comma-separated list in MCP_ALLOWED_ORIGINS).
const allowedOrigins = new Set((process.env.MCP_ALLOWED_ORIGINS ?? '').split(',').map(o => o.trim()).filter(Boolean));

const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Param-*',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
};

async function handler(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  if (origin && !allowedOrigins.has(origin)) {
    return new Response('Forbidden origin', { status: 403 });
  }

  const cors: Record<string, string> = origin ? { ...CORS_HEADERS, 'Access-Control-Allow-Origin': origin } : {};
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

  const response = await withUsage(request, SERVER_VERSION, mcp);
  for (const [k, v] of Object.entries(cors)) response.headers.set(k, v);
  return response;
}

export { handler as GET, handler as POST, handler as OPTIONS };
