import { describe, expect, test } from 'bun:test';
import type { City } from '../cities/cityRegistry';
import { normalizeSearchText, normalizeStopText, parseQuery, runSearch, type SearchEntry } from './query';

const entry = (city: City, district: string, rest: string): SearchEntry => ({
  city,
  district: normalizeSearchText(district),
  text: normalizeStopText(`${district} ${rest}`),
});

// Stops shaped like the real data: district in its own field, no city, alley-level addresses
const ENTRIES: SearchEntry[] = [
  entry('taipei', '中山區', '中庄里 立農街一段 10 號前'),
  entry('taipei', '中山區', '中山北路二段 36巷口'),
  entry('taipei', '內湖區', '港華里 港華街與港墘路口'),
  entry('taipei', '萬華區', '菜園里 雅江街口 Yajiang St.'),
  entry('keelung', '中山區', '西定路 100號'),
  entry('new-taipei', '新莊區', '建福路 50巷口'),
  entry('new-taipei', '中和區', '復興公園前'),
  entry('new-taipei', '中和區', '中和路 240巷口'),
  entry('taichung', '太平區', '新平路三段 346巷口'),
  entry('taichung', '北區', '健行路 與 太原路口'),
  entry('kaohsiung', '岡山區', '後協里 公園路'),
  entry('changhua', '彰化市', '中山路二段'),
  entry('taoyuan', '桃園區', '中正路'),
];

const search = (query: string) => {
  const result = runSearch(ENTRIES, parseQuery(query));
  return { ...result, hits: result.matches.map(i => ENTRIES[i].text) };
};

describe('normalizeSearchText', () => {
  test('unifies 臺/台, full-width characters and spacing', () => {
    expect(normalizeSearchText('臺北市　ＡＢ１２３  號')).toBe('台北市 ab123 號');
  });

  test('stop text drops spaces inside Chinese addresses but not between English words', () => {
    expect(normalizeStopText('中山區 新平路三段 346巷口 Yajiang St.')).toBe('中山區新平路3段346巷口 yajiang st.');
  });
});

describe('parseQuery', () => {
  test('postal code, city and district become filters', () => {
    expect(parseQuery('11449臺北市內湖區港華里港華街53號')).toMatchObject({
      city: 'taipei', district: '內湖區', cities: ['taipei'], tokens: ['港華里港華街53號'],
    });
  });

  test('a district without its city lists every city that has it', () => {
    expect(parseQuery('中山區立農街').cities).toEqual(['taipei', 'keelung']);
    expect(parseQuery('台北市中山區立農街').cities).toEqual(['taipei']);
  });

  test('a short district name, but not when it starts a road', () => {
    expect(parseQuery('中和復興公園')).toMatchObject({ district: '中和區', tokens: ['復興公園'] });
    expect(parseQuery('中山北路二段').district).toBeUndefined();
    expect(parseQuery('中和路240巷').district).toBeUndefined();
  });

  test('districts that look like a city prefix stay districts', () => {
    expect(parseQuery('桃園區中正路')).toMatchObject({ city: undefined, district: '桃園區' });
    expect(parseQuery('彰化市中山路')).toMatchObject({ city: undefined, district: '彰化市' });
  });

  test('a repeated district, sections as digits, and bare numbers', () => {
    expect(parseQuery('八里區八里區中山路四段').tokens).toEqual(['中山路4段']);
    expect(parseQuery('新北市新莊區中平路 116號').tokens).toEqual(['中平路', '116號']);
    expect(parseQuery('no. 6-1, yajiang st, wanhua district, taipei city, 108').tokens).toEqual([
      'no. 6-1', 'yajiang st', 'wanhua district', 'taipei city',
    ]);
  });

  test('the wrong suffix after a short district name', () => {
    expect(parseQuery('沙鹿市')).toMatchObject({ district: '沙鹿區', tokens: [] });
  });
});

describe('runSearch', () => {
  test('the query as typed still works first', () => {
    expect(search('中山北路二段')).toMatchObject({ broadened: false, hits: [ENTRIES[1].text] });
    expect(search('yajiang')).toMatchObject({ broadened: false });
    expect(search('yajiang').hits).toHaveLength(1);
  });

  test('district plus street across separate fields', () => {
    const result = search('中山區立農街');
    expect(result.broadened).toBe(false);
    expect(result.hits).toEqual([ENTRIES[0].text]);
  });

  test('city prefix and 臺/台', () => {
    expect(search('新北市新莊區建福路').hits).toEqual([ENTRIES[5].text]);
    expect(search('台中市北區健行路').hits).toEqual([ENTRIES[9].text]);
  });

  test('a full address is broadened to the alley and says so', () => {
    const result = search('太平區新平路三段346巷30弄15號');
    expect(result).toMatchObject({ broadened: true, searched: '太平區 新平路3段346巷' });
    // The stop's own text had a space ("新平路三段 346巷口")
    expect(result.hits).toEqual([ENTRIES[8].text]);
  });

  test('a house number on a street is broadened to the street', () => {
    const result = search('11449臺北市內湖區港華里港華街53號');
    expect(result.broadened).toBe(true);
    expect(result.hits).toEqual([ENTRIES[2].text]);
  });

  test('a district alone lists the whole district', () => {
    expect(search('高雄市岡山區').hits).toEqual([ENTRIES[10].text]);
  });

  test('filters keep other cities out', () => {
    // Keelung also has 中山區, but the query names Taipei
    expect(search('台北市中山區').hits).toEqual([ENTRIES[0].text, ENTRIES[1].text]);
  });

  test('words that match nothing are dropped', () => {
    const result = search('新北市新莊區 建福路 好市多旁');
    expect(result).toMatchObject({ broadened: true, searched: '新莊區 建福路' });
  });

  test('no match at all, and Latin words are never trimmed to fragments', () => {
    expect(search('okura')).toMatchObject({ matches: [], broadened: false });
  });

  test('whole words are dropped when they never occur together', () => {
    expect(search('新北市新莊區建福路 好市多')).toMatchObject({ broadened: true, searched: '新莊區 建福路' });
    expect(search('台中 淡江 健行路')).toMatchObject({ broadened: true, searched: '健行路' });
  });

  test('a wrong district falls back to the rest of the city', () => {
    const result = search('台北市內湖區立農街');
    expect(result).toMatchObject({ broadened: true, searched: '立農街' });
    expect(result.hits).toEqual([ENTRIES[0].text]);
  });

  test('a house number alone never becomes the search', () => {
    expect(search('新北市新莊區中平路 50巷')).toMatchObject({ matches: [] });
  });

  test('written sections match either form', () => {
    expect(search('中山北路2段').hits).toEqual([ENTRIES[1].text]);
  });

  test('an empty query matches everything', () => {
    expect(search('').matches).toHaveLength(ENTRIES.length);
  });
});

test('addresses distinguish city and county names and recognize Matsu', () => {
  expect(parseQuery('新竹縣竹北市文田街').cities).toEqual(['hsinchu-county']);
  expect(parseQuery('新竹市東區').cities).toEqual(['hsinchu']);
  expect(parseQuery('嘉義市民生南路').cities).toEqual(['chiayi-city']);
  expect(parseQuery('嘉義縣民雄鄉').cities).toEqual(['chiayi-county']);
  expect(parseQuery('臺東縣臺東市').cities).toEqual(['taitung']);
  expect(parseQuery('馬祖南竿鄉').cities).toEqual(['lienchiang']);
});
