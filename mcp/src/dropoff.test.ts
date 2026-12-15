import { afterEach, expect, test } from 'bun:test';
import { parseDropoffSites } from '../../src/utils/dropoff';
import { findNearbyDropoff, inDropoffCoverage, loadDropoffSites, resetDropoffCacheForTests } from './dropoff';

const sites = parseDropoffSites([
  { kind: 'station', 行政區: '大安區', 分隊: '建南\n停車場', 電話: '(02)27000962', 地址: '臺北市大安區建國南路2段臨149號', 備註: '開放時間06：00~23：00，僅收受使用專用垃圾袋之一般垃圾', 經度: 121.53785, 緯度: 25.02882 },
  { kind: 'station', 行政區: '文山區', 分隊: '景美', 電話: '(02)29305836', 地址: '臺北市文山區溪洲街臨220號', 備註: '週三、周日開放時間為06：00~15：00，其餘開放時間為06：00~22：00，僅收受使用專用垃圾袋之一般垃圾及資源回收物(不含廚餘)', 經度: 121.5356, 緯度: 25.00245 },
  { kind: 'foodscraps', 行政區: '內湖區', 分隊: '文德分隊', 地址: '臺北市內湖區潭美街成美橋下', 時間: '18:00～21:00', 備註: '', 經度: 121.582454, 緯度: 25.05473 },
]);

afterEach(() => resetDropoffCacheForTests());

test('nearest first, with open-now status at the given Taipei time', () => {
  // Wednesday 16:00: 建南 open until 23:00, 景美 closed (Wed until 15:00) until Thursday 06:00
  const found = findNearbyDropoff(sites, 25.02, 121.537, { radiusMeters: 9000, limit: 5, clock: { weekday: 3, minutes: 16 * 60 } });
  expect(found.map(s => s.name)).toEqual(['建南停車場', '景美', '文德分隊']);
  expect(found[0]).toMatchObject({ openNow: true, closesAt: '23:00', accepts: ['garbage'], hours: '每天 06:00–23:00', phone: '(02)27000962' });
  expect(found[1]).toMatchObject({ openNow: false, opensAt: { weekday: 4, time: '06:00' } });
  expect(found[0]!.mapUrl).toBe('https://garbage.yukai.dev/?lat=25.028820&lng=121.537850&zoom=17&dropoff=1&utm_source=mcp&utm_medium=referral&utm_campaign=find_dropoff_sites');
});

test('openNow and accepts filter', () => {
  const clock = { weekday: 3, minutes: 19 * 60 };
  expect(findNearbyDropoff(sites, 25.02, 121.537, { radiusMeters: 9000, limit: 5, openNow: true, clock }).map(s => s.name)).toEqual(['建南停車場', '文德分隊']);
  expect(findNearbyDropoff(sites, 25.02, 121.537, { radiusMeters: 9000, limit: 5, accepts: 'foodscraps', clock }).map(s => s.name)).toEqual(['文德分隊']);
});

test('coverage is Taipei only', () => {
  expect(inDropoffCoverage(25.0413, 121.5168)).toBe(true);
  expect(inDropoffCoverage(22.6273, 120.3014)).toBe(false);
});

test('a failed load is not cached', async () => {
  let calls = 0;
  const failing = (async () => {
    calls++;
    return new Response('nope', { status: 503 });
  }) as unknown as typeof fetch;
  await expect(loadDropoffSites(failing)).rejects.toThrow('HTTP 503');
  await expect(loadDropoffSites(failing)).rejects.toThrow('HTTP 503');
  expect(calls).toBe(2);
});
