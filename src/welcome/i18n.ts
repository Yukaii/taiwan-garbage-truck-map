import type { City } from '../cities/cityRegistry';
import { LOCALE_HTML_LANG, localeFromNavigator, parseLocaleTag, SUPPORTED_LOCALES, type Locale } from '../i18n/locales';
import type { WelcomeCopy } from './copy/types';
import { zhTW } from './copy/zh-TW';

export { LOCALE_LABELS, parseLocaleTag, SUPPORTED_LOCALES, type Locale } from '../i18n/locales';
export type { WelcomeCopy } from './copy/types';

export interface WelcomeCityMeta {
  id: City;
  zhName: string;
  names: Record<Locale, string>;
  note: Record<Locale, string>;
  accent: string;
}

const HWMS_NOTE: Record<Locale, string> = {
  'zh-TW': '僅收錄可定位的站點・各路線收運日不同',
  en: 'Geocoded stops only · Days vary by route',
  id: 'Hanya titik yang terpetakan · Hari berbeda tiap rute',
  vi: 'Chỉ gồm các điểm định vị được · Ngày tùy tuyến xe',
  th: 'เฉพาะจุดที่ระบุตำแหน่งได้ · วันขึ้นอยู่กับแต่ละเส้นทาง',
  fil: 'Mga hintuang natukoy sa mapa lang · Iba-iba bawat ruta',
  ja: '位置を特定できた停留所のみ・路線ごとに曜日別',
  ko: '위치를 확인한 정류장만 표시 · 노선별 요일 다름',
};

/**
 * Static city metadata for the lightweight /welcome/ entry so it doesn't pull
 * in all city data adapters. Verified against cityRegistry in i18n.test.ts.
 */
export const WELCOME_CITIES: readonly WelcomeCityMeta[] = [
  {
    id: 'taipei',
    zhName: '台北市',
    names: {
      'zh-TW': '台北市',
      en: 'Taipei City',
      id: 'Kota Taipei',
      vi: 'TP. Đài Bắc',
      th: 'เมืองไทเป',
      fil: 'Lungsod ng Taipei',
      ja: '台北市',
      ko: '타이베이시',
    },
    note: {
      'zh-TW': '需使用專用垃圾袋・週三週日停收',
      en: 'Official bags required · Off Wed & Sun',
      id: 'Wajib kantong resmi · Libur Rab & Min',
      vi: 'Bắt buộc túi chuyên dụng · Nghỉ T4 & CN',
      th: 'ต้องใช้ถุงทางการ · หยุด พ. & อา.',
      fil: 'Kailangan ng opisyal na bag · Pahinga Miy & Lin',
      ja: '指定ゴミ袋が必要・水日お休み',
      ko: '전용 종량제 봉투 필수 · 수·일 휴무',
    },
    accent: 'amber',
  },
  {
    id: 'new-taipei',
    zhName: '新北市',
    names: {
      'zh-TW': '新北市',
      en: 'New Taipei City',
      id: 'Kota New Taipei',
      vi: 'TP. Tân Bắc',
      th: 'เมืองนิวไทเป',
      fil: 'Lungsod ng New Taipei',
      ja: '新北市',
      ko: '신베이시',
    },
    note: {
      'zh-TW': '需使用專用垃圾袋・各站收運日不同',
      en: 'Official bags required · Days vary by stop',
      id: 'Wajib kantong resmi · Hari berbeda tiap titik',
      vi: 'Bắt buộc túi chuyên dụng · Ngày tùy điểm dừng',
      th: 'ต้องใช้ถุงทางการ · วันขึ้นอยู่กับแต่ละจุด',
      fil: 'Kailangan ng opisyal na bag · Iba-iba bawat hintuan',
      ja: '指定ゴミ袋が必要・停留所ごとに曜日別',
      ko: '전용 종량제 봉투 필수 · 정류장별 요일 다름',
    },
    accent: 'sky',
  },
  {
    id: 'keelung',
    zhName: '基隆市',
    names: {
      'zh-TW': '基隆市',
      en: 'Keelung City',
      id: 'Kota Keelung',
      vi: 'TP. Cơ Long',
      th: 'เมืองจีหลง',
      fil: 'Lungsod ng Keelung',
      ja: '基隆市',
      ko: '지룽시',
    },
    note: {
      'zh-TW': '一般袋即可・週三週日停收',
      en: 'Regular bags OK · Off Wed & Sun',
      id: 'Kantong biasa OK · Libur Rab & Min',
      vi: 'Dùng túi thường · Nghỉ T4 & CN',
      th: 'ใช้ถุงธรรมดาได้ · หยุด พ. & อา.',
      fil: 'Pwede ang regular na bag · Pahinga Miy & Lin',
      ja: '普通の袋でOK・水日お休み',
      ko: '일반 봉투 가능 · 수·일 휴무',
    },
    accent: 'cyan',
  },
  {
    id: 'taoyuan',
    zhName: '桃園市',
    names: {
      'zh-TW': '桃園市',
      en: 'Taoyuan City',
      id: 'Kota Taoyuan',
      vi: 'TP. Đào Viên',
      th: 'เมืองเถาหยวน',
      fil: 'Lungsod ng Taoyuan',
      ja: '桃園市',
      ko: '타오위안시',
    },
    note: {
      'zh-TW': '一般袋即可・多數路線週三週日停收',
      en: 'Regular bags OK · Most routes off Wed & Sun',
      id: 'Kantong biasa OK · Sebagian besar libur Rab & Min',
      vi: 'Dùng túi thường · Đa số tuyến nghỉ T4 & CN',
      th: 'ใช้ถุงธรรมดาได้ · ส่วนใหญ่หยุด พ. & อา.',
      fil: 'Pwede ang regular na bag · Karamihan pahinga Miy & Lin',
      ja: '普通の袋でOK・多くは水日お休み',
      ko: '일반 봉투 가능 · 대부분 수·일 휴무',
    },
    accent: 'rose',
  },
  {
    id: 'hsinchu',
    zhName: '新竹市',
    names: {
      'zh-TW': '新竹市',
      en: 'Hsinchu City',
      id: 'Kota Hsinchu',
      vi: 'TP. Tân Trúc',
      th: 'เมืองซินจู๋',
      fil: 'Lungsod ng Hsinchu',
      ja: '新竹市',
      ko: '신주시',
    },
    note: {
      'zh-TW': '一般袋即可・各路線收運日不同',
      en: 'Regular bags OK · Days vary by route',
      id: 'Kantong biasa OK · Hari berbeda tiap rute',
      vi: 'Dùng túi thường · Ngày tùy tuyến xe',
      th: 'ใช้ถุงธรรมดาได้ · วันขึ้นอยู่กับแต่ละเส้นทาง',
      fil: 'Pwede ang regular na bag · Iba-iba bawat ruta',
      ja: '普通の袋でOK・路線ごとに曜日別',
      ko: '일반 봉투 가능 · 노선별 요일 다름',
    },
    accent: 'violet',
  },
  {
    id: 'taichung',
    zhName: '台中市',
    names: {
      'zh-TW': '台中市',
      en: 'Taichung City',
      id: 'Kota Taichung',
      vi: 'TP. Đài Trung',
      th: 'เมืองไถจง',
      fil: 'Lungsod ng Taichung',
      ja: '台中市',
      ko: '타이중시',
    },
    note: {
      'zh-TW': '一般袋即可・含定時定點清運資訊',
      en: 'Regular bags OK · Fixed & route stops',
      id: 'Kantong biasa OK · Termasuk titik tetap & rute',
      vi: 'Dùng túi thường · Gồm điểm cố định & tuyến xe',
      th: 'ใช้ถุงธรรมดาได้ · มีทั้งจุดประจำและเส้นทาง',
      fil: 'Pwede ang regular na bag · May nakatakdang punto at ruta',
      ja: '普通の袋でOK・定時定点回収も収録',
      ko: '일반 봉투 가능 · 지정 거점 수거 포함',
    },
    accent: 'emerald',
  },
  {
    id: 'tainan',
    zhName: '台南市',
    names: {
      'zh-TW': '台南市',
      en: 'Tainan City',
      id: 'Kota Tainan',
      vi: 'TP. Đài Nam',
      th: 'เมืองไถหนาน',
      fil: 'Lungsod ng Tainan',
      ja: '台南市',
      ko: '타이난시',
    },
    note: {
      'zh-TW': '一般袋即可・各站收運日不同',
      en: 'Regular bags OK · Days vary by stop',
      id: 'Kantong biasa OK · Hari berbeda tiap titik',
      vi: 'Dùng túi thường · Ngày tùy điểm dừng',
      th: 'ใช้ถุงธรรมดาได้ · วันขึ้นอยู่กับแต่ละจุด',
      fil: 'Pwede ang regular na bag · Iba-iba bawat hintuan',
      ja: '普通の袋でOK・停留所ごとに曜日別',
      ko: '일반 봉투 가능 · 정류장별 요일 다름',
    },
    accent: 'red',
  },
  {
    id: 'kaohsiung',
    zhName: '高雄市',
    names: {
      'zh-TW': '高雄市',
      en: 'Kaohsiung City',
      id: 'Kota Kaohsiung',
      vi: 'TP. Cao Hùng',
      th: 'เมืองเกาสง',
      fil: 'Lungsod ng Kaohsiung',
      ja: '高雄市',
      ko: '가오슝시',
    },
    note: {
      'zh-TW': '一般袋即可・週三週日停收',
      en: 'Regular bags OK · Off Wed & Sun',
      id: 'Kantong biasa OK · Libur Rab & Min',
      vi: 'Dùng túi thường · Nghỉ T4 & CN',
      th: 'ใช้ถุงธรรมดาได้ · หยุด พ. & อา.',
      fil: 'Pwede ang regular na bag · Pahinga Miy & Lin',
      ja: '普通の袋でOK・水日お休み',
      ko: '일반 봉투 가능 · 수·일 휴무',
    },
    accent: 'orange',
  },
  {
    id: 'yilan',
    zhName: '宜蘭縣',
    names: {
      'zh-TW': '宜蘭縣',
      en: 'Yilan County',
      id: 'Kabupaten Yilan',
      vi: 'Huyện Nghi Lan',
      th: 'มณฑลอี๋หลาน',
      fil: 'Lalawigan ng Yilan',
      ja: '宜蘭県',
      ko: '이란현',
    },
    note: {
      'zh-TW': '一般袋即可・垃圾回收同車',
      en: 'Regular bags OK · Recycling on the same run',
      id: 'Kantong biasa OK · Daur ulang satu jadwal',
      vi: 'Dùng túi thường · Thu rác & tái chế cùng lượt',
      th: 'ใช้ถุงธรรมดาได้ · เก็บขยะและรีไซเคิลรอบเดียวกัน',
      fil: 'Pwede ang regular na bag · Sabay ang resiklo sa ruta',
      ja: '普通の袋でOK・資源ゴミも同じ便',
      ko: '일반 봉투 가능 · 재활용도 같은 차',
    },
    accent: 'lime',
  },
  {
    id: 'changhua',
    zhName: '彰化縣',
    names: {
      'zh-TW': '彰化縣',
      en: 'Changhua County',
      id: 'Kabupaten Changhua',
      vi: 'Huyện Chương Hóa',
      th: 'มณฑลจางฮั่ว',
      fil: 'Lalawigan ng Changhua',
      ja: '彰化県',
      ko: '장화현',
    },
    note: {
      'zh-TW': '一般袋即可・各路線收運日不同',
      en: 'Regular bags OK · Days vary by route',
      id: 'Kantong biasa OK · Hari berbeda tiap rute',
      vi: 'Dùng túi thường · Ngày tùy tuyến xe',
      th: 'ใช้ถุงธรรมดาได้ · วันขึ้นอยู่กับแต่ละเส้นทาง',
      fil: 'Pwede ang regular na bag · Iba-iba bawat ruta',
      ja: '普通の袋でOK・路線ごとに曜日別',
      ko: '일반 봉투 가능 · 노선별 요일 다름',
    },
    accent: 'teal',
  },
  {
    id: 'yunlin',
    zhName: '雲林縣',
    names: {
      'zh-TW': '雲林縣',
      en: 'Yunlin County',
      id: 'Kabupaten Yunlin',
      vi: 'Huyện Vân Lâm',
      th: 'มณฑลหยุนหลิน',
      fil: 'Lalawigan ng Yunlin',
      ja: '雲林県',
      ko: '윈린현',
    },
    note: {
      'zh-TW': '一般袋即可・各路線收運日不同',
      en: 'Regular bags OK · Days vary by route',
      id: 'Kantong biasa OK · Hari berbeda tiap rute',
      vi: 'Dùng túi thường · Ngày tùy tuyến xe',
      th: 'ใช้ถุงธรรมดาได้ · วันขึ้นอยู่กับแต่ละเส้นทาง',
      fil: 'Pwede ang regular na bag · Iba-iba bawat ruta',
      ja: '普通の袋でOK・路線ごとに曜日別',
      ko: '일반 봉투 가능 · 노선별 요일 다름',
    },
    accent: 'indigo',
  },
  {
    id: 'hsinchu-county',
    zhName: '新竹縣',
    names: {
      'zh-TW': '新竹縣',
      en: 'Hsinchu County',
      id: 'Kabupaten Hsinchu',
      vi: 'Huyện Tân Trúc',
      th: 'มณฑลซินจู๋',
      fil: 'Lalawigan ng Hsinchu',
      ja: '新竹県',
      ko: '신주현',
    },
    note: HWMS_NOTE,
    accent: 'green',
  },
  {
    id: 'miaoli',
    zhName: '苗栗縣',
    names: {
      'zh-TW': '苗栗縣',
      en: 'Miaoli County',
      id: 'Kabupaten Miaoli',
      vi: 'Huyện Miêu Lật',
      th: 'มณฑลเหมียวลี่',
      fil: 'Lalawigan ng Miaoli',
      ja: '苗栗県',
      ko: '먀오리현',
    },
    note: HWMS_NOTE,
    accent: 'amber',
  },
  {
    id: 'nantou',
    zhName: '南投縣',
    names: {
      'zh-TW': '南投縣',
      en: 'Nantou County',
      id: 'Kabupaten Nantou',
      vi: 'Huyện Nam Đầu',
      th: 'มณฑลหนานโถว',
      fil: 'Lalawigan ng Nantou',
      ja: '南投県',
      ko: '난터우현',
    },
    note: HWMS_NOTE,
    accent: 'emerald',
  },
  {
    id: 'chiayi-city',
    zhName: '嘉義市',
    names: {
      'zh-TW': '嘉義市',
      en: 'Chiayi City',
      id: 'Kota Chiayi',
      vi: 'TP. Gia Nghĩa',
      th: 'เมืองเจียอี้',
      fil: 'Lungsod ng Chiayi',
      ja: '嘉義市',
      ko: '자이시',
    },
    note: HWMS_NOTE,
    accent: 'rose',
  },
  {
    id: 'chiayi-county',
    zhName: '嘉義縣',
    names: {
      'zh-TW': '嘉義縣',
      en: 'Chiayi County',
      id: 'Kabupaten Chiayi',
      vi: 'Huyện Gia Nghĩa',
      th: 'มณฑลเจียอี้',
      fil: 'Lalawigan ng Chiayi',
      ja: '嘉義県',
      ko: '자이현',
    },
    note: HWMS_NOTE,
    accent: 'orange',
  },
  {
    id: 'pingtung',
    zhName: '屏東縣',
    names: {
      'zh-TW': '屏東縣',
      en: 'Pingtung County',
      id: 'Kabupaten Pingtung',
      vi: 'Huyện Bình Đông',
      th: 'มณฑลผิงตง',
      fil: 'Lalawigan ng Pingtung',
      ja: '屏東県',
      ko: '핑둥현',
    },
    note: HWMS_NOTE,
    accent: 'yellow',
  },
  {
    id: 'hualien',
    zhName: '花蓮縣',
    names: {
      'zh-TW': '花蓮縣',
      en: 'Hualien County',
      id: 'Kabupaten Hualien',
      vi: 'Huyện Hoa Liên',
      th: 'มณฑลฮวาเหลียน',
      fil: 'Lalawigan ng Hualien',
      ja: '花蓮県',
      ko: '화롄현',
    },
    note: HWMS_NOTE,
    accent: 'sky',
  },
  {
    id: 'taitung',
    zhName: '台東縣',
    names: {
      'zh-TW': '台東縣',
      en: 'Taitung County',
      id: 'Kabupaten Taitung',
      vi: 'Huyện Đài Đông',
      th: 'มณฑลไถตง',
      fil: 'Lalawigan ng Taitung',
      ja: '台東県',
      ko: '타이둥현',
    },
    note: HWMS_NOTE,
    accent: 'cyan',
  },
  {
    id: 'penghu',
    zhName: '澎湖縣',
    names: {
      'zh-TW': '澎湖縣',
      en: 'Penghu County',
      id: 'Kabupaten Penghu',
      vi: 'Huyện Bành Hồ',
      th: 'มณฑลเผิงหู',
      fil: 'Lalawigan ng Penghu',
      ja: '澎湖県',
      ko: '펑후현',
    },
    note: HWMS_NOTE,
    accent: 'blue',
  },
  {
    id: 'kinmen',
    zhName: '金門縣',
    names: {
      'zh-TW': '金門縣',
      en: 'Kinmen County',
      id: 'Kabupaten Kinmen',
      vi: 'Huyện Kim Môn',
      th: 'มณฑลจินเหมิน',
      fil: 'Lalawigan ng Kinmen',
      ja: '金門県',
      ko: '진먼현',
    },
    note: HWMS_NOTE,
    accent: 'stone',
  },
  {
    id: 'lienchiang',
    zhName: '連江縣',
    names: {
      'zh-TW': '連江縣',
      en: 'Lienchiang County (Matsu)',
      id: 'Kabupaten Lienchiang (Matsu)',
      vi: 'Huyện Liên Giang (Mã Tổ)',
      th: 'มณฑลเหลียนเจียง (หมาจู่)',
      fil: 'Lalawigan ng Lienchiang (Matsu)',
      ja: '連江県（馬祖）',
      ko: '롄장현(마쭈)',
    },
    note: HWMS_NOTE,
    accent: 'slate',
  },
] as const;

const COPY_LOADERS: Record<Exclude<Locale, 'zh-TW'>, () => Promise<WelcomeCopy>> = {
  en: () => import('./copy/en').then(m => m.en),
  id: () => import('./copy/id').then(m => m.id),
  vi: () => import('./copy/vi').then(m => m.vi),
  th: () => import('./copy/th').then(m => m.th),
  fil: () => import('./copy/fil').then(m => m.fil),
  ja: () => import('./copy/ja').then(m => m.ja),
  ko: () => import('./copy/ko').then(m => m.ko),
};

const loadedCopy: Partial<Record<Locale, WelcomeCopy>> = { 'zh-TW': zhTW };
const pendingCopy: Partial<Record<Locale, Promise<WelcomeCopy>>> = {};

export function hasLoadedWelcomeCopy(locale: Locale): boolean {
  return loadedCopy[locale] !== undefined;
}

export function getLoadedWelcomeCopy(locale: Locale): WelcomeCopy {
  return loadedCopy[locale] ?? zhTW;
}

export function loadWelcomeCopy(locale: Locale): Promise<WelcomeCopy> {
  const cached = loadedCopy[locale];
  if (cached) return Promise.resolve(cached);
  const inflight = pendingCopy[locale];
  if (inflight) return inflight;
  const loader = COPY_LOADERS[locale as Exclude<Locale, 'zh-TW'>];
  const promise = loader().then(copy => {
    loadedCopy[locale] = copy;
    delete pendingCopy[locale];
    return copy;
  }, error => {
    delete pendingCopy[locale];
    throw error;
  });
  pendingCopy[locale] = promise;
  return promise;
}

/** URL path segment for each locale: `/welcome/<slug>/`. */
export const LOCALE_SLUGS: Record<Locale, string> = {
  'zh-TW': 'zh-tw',
  en: 'en',
  id: 'id',
  vi: 'vi',
  th: 'th',
  fil: 'fil',
  ja: 'ja',
  ko: 'ko',
};

/** BCP-47 tags for hreflang / og:locale. */
export const LOCALE_HREFLANG: Record<Locale, string> = LOCALE_HTML_LANG;
export const LOCALE_OG: Record<Locale, string> = {
  'zh-TW': 'zh_TW',
  en: 'en_US',
  id: 'id_ID',
  vi: 'vi_VN',
  th: 'th_TH',
  fil: 'tl_PH',
  ja: 'ja_JP',
  ko: 'ko_KR',
};

export const WELCOME_BASE_PATH = '/welcome/';

export function localePath(locale: Locale): string {
  return `${WELCOME_BASE_PATH}${LOCALE_SLUGS[locale]}/`;
}

/** The locale named by a `/welcome/<slug>/` path, or null for `/welcome/` itself. */
export function localeFromPath(pathname: string): Locale | null {
  const slug = pathname.match(/^\/welcome\/([^/]+)\/?$/)?.[1]?.toLowerCase();
  return SUPPORTED_LOCALES.find((locale) => LOCALE_SLUGS[locale] === slug) ?? null;
}

/**
 * The language a welcome URL is shown in: the `/welcome/<slug>/` path, then a legacy `?lang=`
 * (whose link is rewritten to its `/welcome/<slug>/` page), then zh-TW. Never the browser's
 * language: `/welcome/` is the zh-TW x-default and must render the same for every visitor and
 * crawler. Googlebot renders as en-US, and when `/welcome/` switched to English in place it became
 * a duplicate of `/welcome/en/`, which Google then dropped from the index in its favour.
 */
export function pageLocale(pathname: string, search: string): Locale {
  return localeFromPath(pathname) ?? parseLocaleTag(new URLSearchParams(search).get('lang')) ?? 'zh-TW';
}

/**
 * On the bare `/welcome/` page, the language to offer a link to (the visitor's saved choice, else
 * their browser's), when it isn't the zh-TW the page is shown in. A link, never an in-place switch.
 */
export function suggestedLocale(
  pathname: string,
  search: string,
  savedLocale: string | null,
  navigatorLanguages: readonly string[] = [],
  navigatorLanguage?: string,
): Locale | null {
  if (localeFromPath(pathname) || parseLocaleTag(new URLSearchParams(search).get('lang'))) return null;
  const preferred = parseLocaleTag(savedLocale) ?? localeFromNavigator(navigatorLanguages, navigatorLanguage);
  return preferred && preferred !== 'zh-TW' ? preferred : null;
}

/** The suggestion link's text, written in the language it offers. */
export const LOCALE_SUGGESTION: Record<Locale, string> = {
  'zh-TW': '以繁體中文閱讀這一頁',
  en: 'Read this page in English',
  id: 'Baca halaman ini dalam Bahasa Indonesia',
  vi: 'Đọc trang này bằng tiếng Việt',
  th: 'อ่านหน้านี้เป็นภาษาไทย',
  fil: 'Basahin ang pahinang ito sa Filipino',
  ja: 'このページを日本語で読む',
  ko: '이 페이지를 한국어로 보기',
};

/** The `/welcome/<slug>/` URL for `locale`, dropping `?lang=` but keeping other params and the hash. */
export function buildUrlWithLocale(currentHref: string, locale: Locale): string {
  const url = new URL(currentHref);
  url.pathname = localePath(locale);
  url.searchParams.delete('lang');
  return url.toString();
}
