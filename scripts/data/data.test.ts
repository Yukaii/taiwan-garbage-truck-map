import { describe, expect, test } from 'bun:test';
import { cleanAddress, expandTaichung, jsonLines, mergeKaohsiung, type RecordView } from './sources';
import {
  buildHwmsGeocodeQuery,
  disambiguateRouteName,
  extractEmbeddedCoords,
  mergeHwmsStops,
  parseHwmsWeekdays,
  parseRouteDetailPage,
  parseRouteListPage,
  type HwmsRawStop,
} from './hwms';
import { convertTGOSToWGS84, parseCSVText } from '../geocoding/process-tgos-results';
import {
  extractTaoyuanSession,
  extractTaoyuanVillage,
  normalizeTaoyuanStop,
  parseRunTypeRecycling,
  parseTaoyuanDayText,
  type TaoyuanRawRoute,
  type TaoyuanRawStop,
} from './taoyuan';
import {
  normalizeHsinchuPoints,
  parseHsinchuDays,
  parseHsinchuTimeRange,
  type HsinchuRawPoint,
} from './hsinchu';
import {
  normalizeKeelungRoutes,
  parseKeelungRecyclingDays,
  resolveKeelungDistrict,
  type KeelungRawRoute,
} from './keelung';
import { cityRegistry } from '../../src/cities/cityRegistry';
import { validateRecords } from './validate';
import { normalizeTainanPoints } from './tainan';
import { normalizeYilanRows, type YilanRawRow } from './yilan';

describe('expandTaichung', () => {
  const geocodes = { '台中市中區中山路321號': { longitude: 120.67, latitude: 24.14 } };
  const record = (over: Record<string, string> = {}) => ({
    area: '中區', village: '中華里', car_licence: 'KEQ-0315', caption: '中山路321號(中華路口)', task_type: '定點',
    g_d1_time_s: '07:12', g_d1_time_e: '07:20', g_d3_time_s: '', g_d3_time_e: '', r_d2_time_s: '07:12', r_d2_time_e: '07:20',
    ...over,
  });

  test('one row per served weekday and type; blank times are not served', () => {
    const { rows, missing } = expandTaichung([record()], geocodes);
    expect(missing).toEqual([]);
    expect(rows.map(r => [r.dayOfWeek, r.collectionType, r.arrivalTime])).toEqual([
      [1, 'garbage', '0712'],
      [2, 'recycling', '0712'],
    ]);
    expect(rows[0]!.location).toBe('中山路321號');
  });

  test('keeps the earliest visit per place/day/type', () => {
    const { rows } = expandTaichung([record(), record({ g_d1_time_s: '06:00', g_d1_time_e: '06:05' })], geocodes);
    expect(rows.filter(r => r.dayOfWeek === 1)[0]!.arrivalTime).toBe('0600');
  });

  test('reports addresses missing from the geocode cache', () => {
    expect(expandTaichung([record({ caption: '不存在路1號' })], geocodes).missing).toEqual(['台中市中區不存在路1號']);
  });
});

describe('mergeKaohsiung', () => {
  const geocodes = { '高雄市大樹區九曲路616號前': { longitude: 120.42, latitude: 22.65 } };
  const record = (over = {}) => ({
    area: '大樹區', village: '九曲里', car_licence: 'KEM-1760', caption: '九曲路616號前', today_s: '16:25', today_e: '16:31', task: '垃圾',
    ...over,
  });

  test('labels recycling runs and keeps one stop per coordinate', () => {
    const { rows } = mergeKaohsiung([record({ task: '資收' }), record()], geocodes);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ collectionType: 'recycling', arrivalTime: '1625', departureTime: '1631' });
  });

  test('skips places without a house number', () => {
    expect(mergeKaohsiung([record({ caption: '九曲路口' })], geocodes).noHouseNumber).toBe(1);
  });
});

test('cleanAddress drops parenthesised notes', () => expect(cleanAddress(' 九大路686巷16號(凱群大樓) ')).toBe('九大路686巷16號'));

test('jsonLines writes one record per line', () => {
  expect(jsonLines([{ a: 1 }, { b: 2 }])).toBe('[\n{"a":1},\n{"b":2}\n]\n');
  expect(JSON.parse(jsonLines([{ a: 1 }, { b: 2 }]))).toEqual([{ a: 1 }, { b: 2 }]);
});

describe('validateRecords', () => {
  const good = (n: number): RecordView[] => Array.from({ length: n }, () => ({ name: '站', time: '1830', lat: 25.03, lng: 121.5 }));

  test('accepts a healthy refresh', () => expect(validateRecords({ records: good(100), minRecords: 50, previousCount: 110 })).toEqual([]));

  test('rejects a big drop against what is published', () => {
    expect(validateRecords({ records: good(70), minRecords: 50, previousCount: 100 })[0]).toContain('30% fewer');
  });

  test('rejects an empty or tiny response', () => {
    expect(validateRecords({ records: [], minRecords: 50 })).toHaveLength(1);
  });

  test('rejects broken coordinates and times', () => {
    const records = good(100).map((r, i) => (i < 10 ? { ...r, lat: 0, time: 'xx' } : r));
    expect(validateRecords({ records, minRecords: 50 })).toHaveLength(2);
  });

  test('rejects a refresh with stops outside the city map bounds', () => {
    const bounds = { north: 25.2, south: 25.0, east: 121.6, west: 121.4 };
    expect(validateRecords({ records: good(1000), minRecords: 50, bounds })).toEqual([]);
    const stray = good(1000).map((r, i) => (i < 1 ? { ...r, lat: 24.5 } : r));
    expect(validateRecords({ records: stray, minRecords: 50, bounds })).toEqual([]);
    const district = good(1000).map((r, i) => (i < 50 ? { ...r, lat: 24.5 } : r));
    expect(validateRecords({ records: district, minRecords: 50, bounds })[0]).toContain('50 records lie outside');
  });
});

describe('hwms helpers', () => {
  test('TGOS batch coordinates use the 121° meridian even on the outlying islands', () => {
    for (const [city, x, y, lng, lat] of [
      ['kinmen', -21867.870, 2705534.902, 118.31947, 24.43232],
      ['penghu', 107654.413, 2607994.074, 119.60561, 23.56908],
      ['lienchiang', 145523.924, 2895211.355, 119.95494, 26.16469],
    ] as const) {
      const { longitude, latitude } = convertTGOSToWGS84(x, y);
      expect(longitude).toBeCloseTo(lng, 4);
      expect(latitude).toBeCloseTo(lat, 4);
      expect(convertTGOSToWGS84(lng, lat)).toEqual({ longitude: lng, latitude: lat });
      expect(extractEmbeddedCoords(`站${lat},${lng}`)).toEqual({ location: '站', latitude: lat, longitude: lng });
      const records = [{ name: '站', time: '1800', lat: latitude, lng: longitude }];
      expect(validateRecords({ records, minRecords: 1, bounds: cityRegistry.getCityBounds(city) })).toEqual([]);
    }
  });

  test('parseHwmsWeekdays parses Chinese weekday lists into compact ISO digits', () => {
    expect(parseHwmsWeekdays('一、二、四、五、六')).toBe('12456');
    expect(parseHwmsWeekdays('日、三')).toBe('37');
    expect(parseHwmsWeekdays('')).toBe('');
  });

  test('extractEmbeddedCoords extracts Shetou embedded WGS84 coordinates', () => {
    expect(extractEmbeddedCoords('崙雅巷12號23.888624, 120.587390')).toEqual({
      location: '崙雅巷12號',
      latitude: 23.888624,
      longitude: 120.58739,
    });
    expect(extractEmbeddedCoords('中華路10號')).toEqual({ location: '中華路10號' });
  });

  test('buildHwmsGeocodeQuery cleans satellite prefixes, notes, and prevents landmark false positives', () => {
    expect(buildHwmsGeocodeQuery('彰化縣', '埔鹽鄉', '(衛星=19) 彰化縣埔鹽鄉，埔港路62-7號')).toBe('彰化縣埔鹽鄉埔港路62-7號');
    expect(buildHwmsGeocodeQuery('雲林縣', '斗六市', '台灣銀行')).toBe('雲林縣斗六市台灣銀行');
    expect(buildHwmsGeocodeQuery('彰化縣', '福興鄉', '彰水路(彰化縣福興鄉農會)')).toBe('彰化縣福興鄉彰水路(彰化縣福興鄉農會)');
    expect(buildHwmsGeocodeQuery('彰化縣', '員林市', '2. 彰化縣員林市民生路42號')).toBe('彰化縣員林市民生路42號');
    expect(buildHwmsGeocodeQuery('雲林縣', '土庫鎮', '633台灣雲林縣土庫鎮雲98鄉道23號')).toBe('雲林縣土庫鎮雲98鄉道23號');
    expect(buildHwmsGeocodeQuery('彰化縣', '彰化市', '聖安路743-1號(二四六清運)')).toBe('彰化縣彰化市聖安路743-1號');
  });

  test('disambiguateRouteName prevents generic route collisions across townships', () => {
    expect(disambiguateRouteName('斗六市', '第1線')).toBe('斗六市 第1線');
    expect(disambiguateRouteName('斗六市', '斗六市A線')).toBe('斗六市A線');
  });

  test('parses HWMS list and detail HTML tables', () => {
    const listHtml = `
      <table class="table-striped"><tbody>
        <tr><td>彰化縣</td><td>員林市</td><td>沿街</td><td>N50020023</td><td><a href="/dispPageBox/trans.aspx?ddsPageID=LINEINFO&amp;dbid=123">第1線</a></td></tr>
      </tbody></table>
      <a data-page="1">1</a><a data-page="4">4</a>
    `;
    const parsedList = parseRouteListPage(listHtml);
    expect(parsedList.maxPage).toBe(4);
    expect(parsedList.routes).toEqual([
      { dbid: '123', county: '彰化縣', district: '員林市', method: '沿街', routeSeq: 'N50020023', routeName: '第1線' },
    ]);

    const detailHtml = `
      <table class="table-bordered"><tbody>
        <tr><td>1</td><td>民生路42號</td><td>18:05</td><td>一、二、四</td><td>一</td><td>二、四</td></tr>
      </tbody></table>
    `;
    expect(parseRouteDetailPage(detailHtml, parsedList.routes[0]!)).toHaveLength(1);
  });

  test('mergeHwmsStops prefers embedded coordinates, caches others, and skips blank times', () => {
    const stops: HwmsRawStop[] = [
      { dbid: '1', county: '彰化縣', district: '社頭鄉', method: '沿街', routeSeq: 'N1', routeName: 'A線', seq: 1, location: '崙雅巷12號23.888624, 120.587390', time: '18:00', garbageDays: '一、四', foodscrapsDays: '', recyclingDays: '四' },
      { dbid: '1', county: '彰化縣', district: '社頭鄉', method: '沿街', routeSeq: 'N1', routeName: 'A線', seq: 2, location: '社頭路10號', time: '18:10', garbageDays: '一、四', foodscrapsDays: '', recyclingDays: '' },
      { dbid: '1', county: '彰化縣', district: '社頭鄉', method: '沿街', routeSeq: 'N1', routeName: 'A線', seq: 3, location: '未知地點', time: '18:20', garbageDays: '一', foodscrapsDays: '', recyclingDays: '' },
      { dbid: '1', county: '彰化縣', district: '社頭鄉', method: '沿街', routeSeq: 'N1', routeName: 'A線', seq: 4, location: '空白時間', time: '', garbageDays: '一', foodscrapsDays: '', recyclingDays: '' },
    ];
    const geocodes = { '彰化縣社頭鄉社頭路10號': { longitude: 120.59, latitude: 23.89 } };
    const { records, missingGeocodes } = mergeHwmsStops('changhua', stops, geocodes);
    expect(records).toHaveLength(2);
    expect(records[0]).toMatchObject({ route: '社頭鄉 A線', arrivalTime: '1800', departureTime: '1805', garbageDays: '14', recyclingDays: '4', latitude: '23.888624' });
    expect(records[1]).toMatchObject({ location: '社頭路10號', arrivalTime: '1810', departureTime: '1815' });
    expect(missingGeocodes).toEqual(['彰化縣社頭鄉未知地點']);
  });
});

describe('process-tgos-results parseCSVText', () => {
  test('preserves native ideographic commas, restores ASCII commas from metadata, and takes first semicolon match', () => {
    const csv =
      '\uFEFFid,Address,Response_Address,Response_X,Response_Y\r\n' +
      '1,雲林縣斗南鎮東科七街(二、四、六),雲林縣斗南鎮東科七街1號;2號,203283.590;203274.340,2622925.770;2622912.069\r\n' +
      '2,"號 No. 6-1、 和平街",找不到指定的門牌地址。,,\r\n';
    const meta = new Map([
      ['號 No. 6-1、 和平街', '號 No. 6-1, 和平街'],
      ['雲林縣斗南鎮東科七街(二、四、六)', '雲林縣斗南鎮東科七街(二、四、六)'],
    ]);

    const parsed = parseCSVText(csv, meta, true);
    expect(parsed).toEqual([
      {
        id: '1',
        Address: '雲林縣斗南鎮東科七街(二、四、六)',
        Response_Address: '雲林縣斗南鎮東科七街1號',
        Response_X: '203283.590',
        Response_Y: '2622925.770',
      },
      {
        id: '2',
        Address: '號 No. 6-1, 和平街',
        Response_Address: '找不到指定的門牌地址。',
        Response_X: '',
        Response_Y: '',
      },
    ]);

    // Without metadata, preserveIdeographicComma still prevents rewriting 、 to ,
    const noMeta = parseCSVText(csv, undefined, true);
    expect(noMeta[0]!.Address).toBe('雲林縣斗南鎮東科七街(二、四、六)');
  });
});

describe('taoyuan helpers', () => {
  test('extractTaoyuanSession reads random_form and district options', () => {
    const html = `
      <input type="hidden" id="random_form" value="-12345">
      <select id="realtime-gid">
        <option value="">請選擇行政區</option>
        <option value="lagi2-003">桃園區</option>
        <option value="lagi2-004">中壢區</option>
      </select>
    `;
    expect(extractTaoyuanSession(html)).toEqual({
      randomForm: '-12345',
      districts: [
        { gid: 'lagi2-003', name: '桃園區' },
        { gid: 'lagi2-004', name: '中壢區' },
      ],
    });
  });

  test('parseTaoyuanDayText and parseRunTypeRecycling decode schedule formats', () => {
    expect(parseTaoyuanDayText('班表時間：16:55')).toEqual({ kind: 'generic', days: '' });
    expect(parseTaoyuanDayText('星期二,五,六：17:05')).toEqual({ kind: 'explicit', days: '256' });
    expect(parseTaoyuanDayText('星期一：18:00\n星期四：18:05')).toEqual({ kind: 'explicit', days: '14' });
    expect(parseTaoyuanDayText('')).toEqual({ kind: 'empty', days: '' });

    expect(parseRunTypeRecycling('0221222')).toBe('12456');
    expect(parseRunTypeRecycling('0111111')).toBe('');
    expect(parseRunTypeRecycling('0212121')).toBe('135');
  });

  test('extractTaoyuanVillage extracts village names and ignores operational notes', () => {
    expect(extractTaoyuanVillage('泰山里')).toBe('泰山里');
    expect(extractTaoyuanVillage('定點(沿途不清運),莊敬里')).toBe('莊敬里');
    expect(extractTaoyuanVillage('有通知才清運')).toBe('');
    expect(extractTaoyuanVillage('')).toBe('');
  });

  test('normalizeTaoyuanStop handles generic, split-day, recycling-only, and blank-time stops', () => {
    const baseRoute: TaoyuanRawRoute = {
      gid: 'lagi2-003',
      district: '桃園區',
      routing_id: 'lagi2-003_4_1',
      routing_name: '中路區第一區',
      run_type: '0221222',
      car1: '721-S5',
    };
    const baseStop: TaoyuanRawStop = {
      poi_id: 25279,
      seq: 1,
      poi_name: '泰成路62巷67號至37號',
      arrive_time: '16:55',
      show_arrive_time: '班表時間：16:55',
      show_memo_time: '',
      show_recycle_arrive_time: '班表時間：16:55',
      show_recycle_memo_time: '',
      show_memo: '泰山里',
      lat: 24.9888,
      lng: 121.29755,
    };

    expect(normalizeTaoyuanStop(baseRoute, baseStop)).toEqual({
      district: '桃園區',
      village: '泰山里',
      routingId: 'lagi2-003_4_1',
      route: '桃園區 中路區第一區',
      car: '721-S5',
      poiId: 25279,
      seq: 1,
      location: '泰成路62巷67號至37號',
      arrivalTime: '1655',
      departureTime: '1700',
      longitude: '121.29755',
      latitude: '24.9888',
      garbageDays: '12456',
      recyclingDays: '12456',
      foodscrapsDays: '12456',
    });

    // Split days across show_arrive_time + show_memo_time
    const split = normalizeTaoyuanStop(baseRoute, {
      ...baseStop,
      show_arrive_time: '星期二,五,六：17:05',
      show_memo_time: '星期一,四：17:10',
      show_recycle_arrive_time: '星期二,五,六：17:05',
      show_recycle_memo_time: '',
      arrive_time: '17:05',
    });
    expect(split).toMatchObject({ garbageDays: '12456', recyclingDays: '256', foodscrapsDays: '12456' });

    // Dedicated recycling-only route
    const recycleOnly = normalizeTaoyuanStop(
      { ...baseRoute, district: '八德區', routing_id: 'lagi2-002_C_5', routing_name: 'E', run_type: '0111111' },
      { ...baseStop, show_arrive_time: '', show_recycle_arrive_time: '星期一,四,六：07:55', show_memo: '', arrive_time: '07:55' },
    );
    expect(recycleOnly).toMatchObject({ route: '八德區 E', village: '', recyclingDays: '146' });
    expect(recycleOnly?.garbageDays).toBeUndefined();
    expect(recycleOnly?.foodscrapsDays).toBeUndefined();

    // Blank time is skipped
    expect(normalizeTaoyuanStop(baseRoute, { ...baseStop, arrive_time: '' })).toBeNull();
  });
});

describe('hsinchu helpers', () => {
  test('parseHsinchuDays maps Sunday 0 to ISO 7 and deduplicates/sorts digits', () => {
    expect(parseHsinchuDays('1,2,4,5,6')).toBe('12456');
    expect(parseHsinchuDays('0')).toBe('7');
    expect(parseHsinchuDays('6,0,1')).toBe('167');
    expect(parseHsinchuDays('')).toBe('');
  });

  test('parseHsinchuTimeRange parses HH:MM~HH:MM and falls back to +5 min when end is absent', () => {
    expect(parseHsinchuTimeRange('12:46~12:47')).toEqual({ arrivalTime: '1246', departureTime: '1247' });
    expect(parseHsinchuTimeRange('18:30')).toEqual({ arrivalTime: '1830', departureTime: '1835' });
    expect(parseHsinchuTimeRange('')).toBeNull();
  });

  test('normalizeHsinchuPoints maps districts, infers district=-1 from route majority, and skips invalid rows', () => {
    const raw: HsinchuRawPoint[] = [
      {
        routeId: '214',
        routeName: '6-4新光食品路(主、晚上)',
        pointId: '3234',
        pointName: '高峰路536巷與高峰路口',
        address: '高峰路536巷（番仔嶺小吃）',
        district: '-1',
        seq: '23',
        time: '19:11~19:12',
        trashDay: '1,2,4,5,6',
        recycleDay: '1,5',
        lon: '120.9852',
        lat: '24.77519',
      },
      {
        routeId: '214',
        routeName: '6-4新光食品路(主、晚上)',
        pointId: '3200',
        pointName: '食品路100號',
        district: '2',
        seq: '1',
        time: '18:30~18:35',
        trashDay: '1,2,4,5,6',
        recycleDay: '1,5',
        lon: '120.972',
        lat: '24.795',
      },
      {
        routeId: '300',
        routeName: '5-18週日清五班',
        pointId: '9001',
        pointName: '牛埔路331號',
        district: '3',
        seq: '2',
        time: '19:53~19:55',
        trashDay: '0',
        recycleDay: '',
        lon: '120.9445',
        lat: '24.7984',
      },
      {
        routeId: '999',
        routeName: '無效路線',
        pointId: '9999',
        pointName: '無時間站點',
        district: '1',
        seq: '1',
        time: '',
        lon: '120.96',
        lat: '24.81',
      },
    ];

    const result = normalizeHsinchuPoints(raw);
    expect(result.routeCount).toBe(2);
    expect(result.districtCount).toBe(2);
    expect(result.skippedCount).toBe(1);
    expect(result.records).toEqual([
      {
        district: '東區',
        routeId: '214',
        route: '6-4新光食品路(主、晚上)',
        pointId: '3200',
        seq: 1,
        location: '食品路100號',
        arrivalTime: '1830',
        departureTime: '1835',
        longitude: '120.972',
        latitude: '24.795',
        garbageDays: '12456',
        recyclingDays: '15',
        foodscrapsDays: '12456',
      },
      {
        district: '東區',
        routeId: '214',
        route: '6-4新光食品路(主、晚上)',
        pointId: '3234',
        seq: 23,
        location: '高峰路536巷與高峰路口',
        arrivalTime: '1911',
        departureTime: '1912',
        longitude: '120.9852',
        latitude: '24.77519',
        garbageDays: '12456',
        recyclingDays: '15',
        foodscrapsDays: '12456',
      },
      {
        district: '香山區',
        routeId: '300',
        route: '5-18週日清五班',
        pointId: '9001',
        seq: 2,
        location: '牛埔路331號',
        arrivalTime: '1953',
        departureTime: '1955',
        longitude: '120.9445',
        latitude: '24.7984',
        garbageDays: '7',
        foodscrapsDays: '7',
      },
    ]);
  });
});

describe('keelung helpers', () => {
  test('resolveKeelungDistrict maps postal codes and falls back to routeName', () => {
    expect(resolveKeelungDistrict(205, '1-1暖暖區八堵路185巷95號')).toBe('暖暖區');
    expect(resolveKeelungDistrict(undefined, '14-1仁愛區精一路口')).toBe('仁愛區');
    expect(resolveKeelungDistrict(999, '未知路線')).toBe('');
  });

  test('parseKeelungRecyclingDays handles explicit digits, district-split, and period-split rules', () => {
    expect(parseKeelungRecyclingDays('2,4,6', '星期一、五', '暖暖區', '1747')).toBe('246');
    expect(parseKeelungRecyclingDays('', '星期二、四、六', '暖暖區', '1947')).toBe('246');
    expect(
      parseKeelungRecyclingDays('', '信義區 星期一、五、六；中正區 星期一、四、五', '信義區', '2000'),
    ).toBe('156');
    expect(
      parseKeelungRecyclingDays('', '信義區 星期一、五、六；中正區 星期一、四、五', '中正區', '1720'),
    ).toBe('145');
    expect(
      parseKeelungRecyclingDays('', '星期二、四、六 (下午)；星期一、五 (晚上)', '仁愛區', '1445'),
    ).toBe('246');
    expect(
      parseKeelungRecyclingDays('', '星期二、四、六 (下午)；星期一、五 (晚上)', '仁愛區', '1943'),
    ).toBe('15');
  });

  test('normalizeKeelungRoutes normalizes enabled routes and skips disabled routes', () => {
    const routes: KeelungRawRoute[] = [
      {
        _id: 'r1',
        routeName: '1-2暖暖區金華街120號',
        area: 205,
        dutyDay: '1,2,4,5,6',
        recycleDay: '',
        recycleTime: '星期二、四、六',
        estimatedTime: ['19:47', '20:40'],
        state: 'enabled',
        stopList: [
          {
            stopId: 's1',
            sequence: 1,
            estimatedArrivalTime: '19:47',
            estimatedDepartureTime: '19:50',
            stopName: '金華街120號',
            location: { type: 'Point', coordinates: [121.7252, 25.10089] },
          },
          {
            stopId: 's2',
            sequence: 2,
            estimatedArrivalTime: '',
            stopName: '缺時間站',
            location: { type: 'Point', coordinates: [121.726, 25.101] },
          },
        ],
      },
      {
        _id: 'r2',
        routeName: '停用路線',
        area: 200,
        dutyDay: '1,2,4,5,6',
        state: 'disabled',
        stopList: [
          {
            stopId: 's3',
            sequence: 1,
            estimatedArrivalTime: '18:00',
            stopName: '愛五路1號',
            location: { type: 'Point', coordinates: [121.74, 25.13] },
          },
        ],
      },
    ];

    const result = normalizeKeelungRoutes(routes);
    expect(result.routeCount).toBe(1);
    expect(result.districtCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.records).toEqual([
      {
        district: '暖暖區',
        routeId: 'r1',
        route: '1-2暖暖區金華街120號',
        stopId: 's1',
        seq: 1,
        location: '金華街120號',
        arrivalTime: '1947',
        departureTime: '1950',
        longitude: '121.7252',
        latitude: '25.10089',
        garbageDays: '12456',
        recyclingDays: '246',
        foodscrapsDays: '12456',
      },
    ]);
  });
});

describe('tainan', () => {
  test('normalizes rows, reads Chinese weekdays and drops 無清運 recycling', () => {
    const { records, routeCount, districtCount, skippedCount } = normalizeTainanPoints([
      { AREA: '山上區', ROUTEID: '18', ROUTEORDER: 2, VILLAGE: '豐德里', POINTNAME: '隙子口58-3號前', TIME: '17:10', LONGITUDE: 120.360335, LATITUDE: 23.081829, WORKDAY: '一、二、四、六', RECYCLEDAY: '二、六' },
      { AREA: '山上區', ROUTEID: '18', ROUTEORDER: 1, VILLAGE: '豐德里', POINTNAME: '隙子口1-1號前', TIME: '17:00', LONGITUDE: 120.367805, LATITUDE: 23.079028, WORKDAY: '一、二、三、四、五、六、日', RECYCLEDAY: '無清運' },
      { AREA: '東區', ROUTEID: '3', ROUTEORDER: 1, POINTNAME: '', TIME: '17:00', LONGITUDE: 120.2, LATITUDE: 23, WORKDAY: '一' },
    ]);
    expect(skippedCount).toBe(1);
    expect(routeCount).toBe(1);
    expect(districtCount).toBe(1);
    expect(records.map(r => r.seq)).toEqual([1, 2]);
    expect(records[0]).toMatchObject({ route: '山上區 18號路線', arrivalTime: '1700', departureTime: '1705', garbageDays: '1234567' });
    expect(records[0]!.recyclingDays).toBeUndefined();
    expect(records[1]).toMatchObject({ garbageDays: '1246', recyclingDays: '26' });
  });
});

describe('yilan', () => {
  const row = (over: Partial<YilanRawRow>): YilanRawRow => ({
    星期: '1', 鄉鎮市: '五結鄉清潔隊', 站序: '1', 表定時間: '15:55', 車號: 'KEP-0283', 路線名稱: '路線1', 清運點名稱: '中正路一段1號', 緯度: '24.68', 經度: '121.79', ...over,
  });

  test('groups weekday rows into one record per stop and time, and names generic routes by township', () => {
    const { records, districtCount } = normalizeYilanRows([
      row({ 星期: '1' }),
      row({ 星期: '2' }),
      row({ 星期: '4' }),
      // Sundays an hour earlier: its own record
      row({ 星期: '7', 表定時間: '14:55' }),
      row({ 鄉鎮市: '礁溪鄉清潔隊', 清運點名稱: '礁溪路1號' }),
    ]);
    expect(districtCount).toBe(2);
    expect(records).toHaveLength(3);
    const wujie = records.filter(r => r.district === '五結鄉');
    expect(wujie.map(r => [r.route, r.arrivalTime, r.garbageDays, r.recyclingDays])).toEqual([
      ['五結鄉 路線1', '1455', '7', '7'],
      ['五結鄉 路線1', '1555', '124', '124'],
    ]);
    expect(records.find(r => r.district === '礁溪鄉')!.route).toBe('礁溪鄉 路線1');
  });
});
