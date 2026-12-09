import { describe, expect, test } from 'bun:test';
import { dropoffStatus, formatOpeningHours, parseAccepts, parseDropoffSites, parseOpeningHours } from './dropoff';

const h = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const WEEKDAYS_BUT_WED_SUN = [1, 2, 4, 5, 6];
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

// Every 備註 in data.taipei's 限時收受點 (data.gov.tw 132357) as of 2026-12-09, verbatim
const REAL_NOTES = [
  '周三、周日開放時間為06：00~16：00，其餘開放時間為06：00~22：00',
  '開放時間06：00~23：00',
  '開放時間07：00~10：00、14：00 ~17：00、20：00 ~ 22：00',
  '開放時間06：00~11：00、14：00~21：00',
  '開放時間06：00~16：30加油站旁',
  '其他開放時間06：00~19：00',
  '開放時間06：00~16：00、20：00~22：00',
  '開放時間06：00~17：00',
  '開放時間06：00~23：00，僅收受使用專用垃圾袋之一般垃圾',
  '開放時間06：00~11：00、13：30~16：30，僅收受使用專用垃圾袋之一般垃圾及資源回收物(不含廚餘)',
  '開放時間06：00~16：00',
  '開放時間：06：00∼11：00、13：30∼16：30 \n其他：開放時間 06：00∼11：00、13：30∼16：30，僅收受使用專用垃圾袋之一般垃圾及資源回收物(不含廚餘)',
  '收受時間為每周一、二、四、五、六上午07：00~08：00，僅收受專用垃圾袋之一般垃圾',
  '開放時間08：00~08：30(每周三、日、颱風天、停班日暫停開放)',
  '週三、周日開放時間為06：00~15：00，其餘開放時間為06：00~22：00，僅收受使用專用垃圾袋之一般垃圾及資源回收物(不含廚餘)',
  '開放時間為周一至周六06：00~23：00',
  '開放時間為週三、周日06：00~16：30',
  '周三、周日開放時間為06：00~16：30，其餘時間正常開放(06：00~23：00)',
  '開放時間06：00~23：00，淡3號疏散門外',
];

describe('parseOpeningHours', () => {
  test('understands every note Taipei publishes', () => {
    for (const note of REAL_NOTES) expect({ note, hours: parseOpeningHours(note) !== null }).toEqual({ note, hours: true });
  });

  test('plain hours apply every day, several ranges in order', () => {
    expect(parseOpeningHours('開放時間07：00~10：00、14：00 ~17：00、20：00 ~ 22：00')).toEqual([
      { days: EVERY_DAY, ranges: [[h('07:00'), h('10:00')], [h('14:00'), h('17:00')], [h('20:00'), h('22:00')]] },
    ]);
  });

  test('Wednesday/Sunday hours and 「其餘」 for the other days', () => {
    expect(parseOpeningHours(REAL_NOTES[0]!)).toEqual([
      { days: [3, 7], ranges: [[h('06:00'), h('16:00')]] },
      { days: WEEKDAYS_BUT_WED_SUN, ranges: [[h('06:00'), h('22:00')]] },
    ]);
    // 「其餘時間正常開放(06：00~23：00)」
    expect(parseOpeningHours(REAL_NOTES[17]!)?.[1]).toEqual({ days: WEEKDAYS_BUT_WED_SUN, ranges: [[h('06:00'), h('23:00')]] });
  });

  test('day lists, spans and Wednesday/Sunday-only sites', () => {
    expect(parseOpeningHours(REAL_NOTES[12]!)).toEqual([{ days: [1, 2, 4, 5, 6], ranges: [[h('07:00'), h('08:00')]] }]);
    expect(parseOpeningHours(REAL_NOTES[15]!)).toEqual([{ days: [1, 2, 3, 4, 5, 6], ranges: [[h('06:00'), h('23:00')]] }]);
    expect(parseOpeningHours(REAL_NOTES[16]!)).toEqual([{ days: [3, 7], ranges: [[h('06:00'), h('16:30')]] }]);
  });

  test('「(每周三、日…暫停開放)」 closes those days', () => {
    expect(parseOpeningHours(REAL_NOTES[13]!)).toEqual([{ days: WEEKDAYS_BUT_WED_SUN, ranges: [[h('08:00'), h('08:30')]] }]);
  });

  test('the same hours written twice are one rule', () => {
    expect(parseOpeningHours(REAL_NOTES[11]!)).toEqual([
      { days: EVERY_DAY, ranges: [[h('06:00'), h('11:00')], [h('13:30'), h('16:30')]] },
    ]);
  });

  test('food-scrap points: their own days, ASCII dashes and tildes', () => {
    expect(parseOpeningHours('18:00-21:00', [3, 7])).toEqual([{ days: [3, 7], ranges: [[h('18:00'), h('21:00')]] }]);
    expect(parseOpeningHours('6:00 ~ 17:00', [3, 7])).toEqual([{ days: [3, 7], ranges: [[h('06:00'), h('17:00')]] }]);
  });

  test('no times, no hours (the note is shown instead)', () => {
    expect(parseOpeningHours('請洽分隊')).toBeNull();
    expect(parseOpeningHours('')).toBeNull();
  });
});

test('parseAccepts reads 「僅收受…」 restrictions', () => {
  expect(parseAccepts('開放時間06：00~23：00')).toEqual(['garbage', 'recycling', 'foodscraps']);
  expect(parseAccepts(REAL_NOTES[8]!)).toEqual(['garbage']);
  expect(parseAccepts(REAL_NOTES[9]!)).toEqual(['garbage', 'recycling']);
  expect(parseAccepts(REAL_NOTES[12]!)).toEqual(['garbage']);
});

describe('dropoffStatus', () => {
  const site = { hours: parseOpeningHours(REAL_NOTES[0]!) };
  test('open now, until when', () => {
    expect(dropoffStatus(site, { weekday: 1, minutes: h('21:00') })).toEqual({ open: true, closesAt: h('22:00') });
    expect(dropoffStatus(site, { weekday: 3, minutes: h('15:59') })).toEqual({ open: true, closesAt: h('16:00') });
  });
  test('closed: the next opening, today or a later day', () => {
    expect(dropoffStatus(site, { weekday: 3, minutes: h('16:00') })).toEqual({ open: false, opensAt: { weekday: 4, minutes: h('06:00') } });
    expect(dropoffStatus(site, { weekday: 1, minutes: h('05:00') })).toEqual({ open: false, opensAt: { weekday: 1, minutes: h('06:00') } });
    // Sunday night wraps to Monday
    expect(dropoffStatus(site, { weekday: 7, minutes: h('23:00') })).toEqual({ open: false, opensAt: { weekday: 1, minutes: h('06:00') } });
  });
  test('unknown hours have no status', () => {
    expect(dropoffStatus({ hours: null }, { weekday: 1, minutes: 0 })).toBeNull();
  });
});

test('parseDropoffSites joins names split across lines and keeps food-scrap days', () => {
  const sites = parseDropoffSites([
    { kind: 'station', 行政區: '大安區', 分隊: '建南\n停車場', 電話: '(02)27000962', 地址: '臺北市大安區建國南路2段臨149號', 備註: REAL_NOTES[8]!, 經度: '121.53785', 緯度: '25.02882' },
    { kind: 'foodscraps', 行政區: '內湖區', 分隊: '文德分隊', 地址: '臺北市內湖區潭美街成美橋下', 時間: '18:00～21:00', 備註: '', 經度: 121.582454, 緯度: 25.05473 },
    { kind: 'station', 行政區: '大安區', 分隊: '壞', 地址: 'x', 備註: '', 經度: '', 緯度: '' },
  ]);
  expect(sites).toHaveLength(2);
  expect(sites[0]).toMatchObject({ id: 'station-大安區-建南停車場', name: '建南停車場', accepts: ['garbage'], phone: '(02)27000962' });
  expect(sites[1]).toMatchObject({ kind: 'foodscraps', accepts: ['foodscraps'], hours: [{ days: [3, 7], ranges: [[h('18:00'), h('21:00')]] }] });
  expect(formatOpeningHours(sites[1]!.hours)).toBe('周三、日 18:00–21:00');
  expect(formatOpeningHours(parseOpeningHours(REAL_NOTES[1]!))).toBe('每天 06:00–23:00');
  expect(formatOpeningHours(parseOpeningHours(REAL_NOTES[15]!))).toBe('周一至周六 06:00–23:00');
});
