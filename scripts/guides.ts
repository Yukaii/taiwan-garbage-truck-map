/**
 * Evergreen practical rule guides under /guide/:
 *   - /guide/ (index hub)
 *   - /guide/rules/ + /guide/{en,vi,id,th}/rules/ (official bags, recycling, food scraps, fines)
 *   - /guide/holidays/ + /guide/{en,vi,id,th}/holidays/ (missed the truck, Wed/Sun off, Lunar New Year, typhoons)
 *
 * Prerendered as plain HTML (no client JS bundle) with full hreflang alternates, Article + FAQPage
 * JSON-LD, a 22-city bag table driven by WELCOME_CITIES, and the shared GA open_map tag (`from: 'guide_page'`).
 */
import { LOCALE_HTML_LANG, LOCALE_LABELS } from '../src/i18n/locales';
import { WELCOME_CITIES } from '../src/welcome/i18n';

const ORIGIN = 'https://garbage.yukai.dev';
export const GUIDE_UPDATED = '2026-12-30';
export const GUIDE_BASE_PATH = '/guide/';

export const GUIDE_LOCALES = ['zh-TW', 'en', 'vi', 'id', 'th'] as const;
export type GuideLocale = (typeof GUIDE_LOCALES)[number];
export type GuideSlug = 'rules' | 'holidays';

const LOCALE_SLUG: Record<GuideLocale, string> = {
  'zh-TW': 'zh-tw',
  en: 'en',
  vi: 'vi',
  id: 'id',
  th: 'th',
};

/** Official pay-as-you-throw bag cities (台北市 & 新北市). All other 20 cities/counties accept regular bags. */
const OFFICIAL_BAG_CITIES = new Set(['taipei', 'new-taipei']);

const esc = (v: string) =>
  v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

export function guidePath(slug: GuideSlug, locale: GuideLocale = 'zh-TW'): string {
  return locale === 'zh-TW' ? `/guide/${slug}/` : `/guide/${LOCALE_SLUG[locale]}/${slug}/`;
}

function mapUrl(locale: GuideLocale, extra = ''): string {
  const params = new URLSearchParams();
  if (locale !== 'zh-TW') params.set('lang', LOCALE_SLUG[locale]);
  if (extra) {
    for (const [k, v] of new URLSearchParams(extra)) params.set(k, v);
  }
  const qs = params.toString();
  return `${ORIGIN}/${qs ? `?${qs}` : ''}`;
}

interface GuideCopy {
  title: string;
  description: string;
  h1: string;
  lead: string;
  ctaMap: string;
  ctaWelcome: string;
  updatedLabel: string;
  langNavLabel: string;
  homeLabel: string;
  hubLabel: string;
  sections: { heading: string; html: string }[];
  faqHeading: string;
  faq: [q: string, a: string][];
  otherGuideLabel: string;
  otherGuideTitle: string;
  disclaimer: string;
}

function cityBagTable(locale: GuideLocale): string {
  const headers: Record<GuideLocale, [string, string, string, string]> = {
    'zh-TW': ['縣市', '一般垃圾袋規定', '備註', '時間表'],
    en: ['City / County', 'General Garbage Bag', 'Notes', 'Schedule'],
    vi: ['Thành phố / Huyện', 'Túi rác thông thường', 'Ghi chú', 'Lịch trình'],
    id: ['Kota / Kabupaten', 'Kantong Sampah Umum', 'Catatan', 'Jadwal'],
    th: ['เมือง / มณฑล', 'ถุงขยะทั่วไป', 'หมายเหตุ', 'ตารางเวลา'],
  };
  const bagStatus: Record<GuideLocale, { official: string; regular: string; schedule: string }> = {
    'zh-TW': { official: '專用垃圾袋（雙北通用）', regular: '一般垃圾袋即可', schedule: '查看時間表' },
    en: { official: 'Official bag required (Taipei/New Taipei mutual)', regular: 'Regular bags OK', schedule: 'Schedule' },
    vi: { official: 'Bắt buộc túi chuyên dụng (dùng chung Đài Bắc & Tân Bắc)', regular: 'Dùng túi thường được', schedule: 'Xem lịch' },
    id: { official: 'Wajib kantong resmi (berlaku Taipei & New Taipei)', regular: 'Kantong biasa OK', schedule: 'Jadwal' },
    th: { official: 'ต้องใช้ถุงทางการ (ใช้ร่วมกันไทเป–นิวไทเปได้)', regular: 'ใช้ถุงธรรมดาได้', schedule: 'ตารางเวลา' },
  };
  const [hCity, hBag, hNote, hLink] = headers[locale];
  const st = bagStatus[locale];
  const rows = WELCOME_CITIES.map(c => {
    const req = OFFICIAL_BAG_CITIES.has(c.id);
    const bag = req ? `<strong>${esc(st.official)}</strong>` : esc(st.regular);
    return `<tr><td>${esc(c.names[locale])}</td><td>${bag}</td><td>${esc(c.note[locale])}</td><td><a href="/${c.id}/">${esc(st.schedule)}</a></td></tr>`;
  }).join('');
  return `<div class="table-scroll" role="region" aria-label="${esc(hCity)}" tabindex="0"><table><thead><tr><th scope="col">${esc(hCity)}</th><th scope="col">${esc(hBag)}</th><th scope="col">${esc(hNote)}</th><th scope="col">${esc(hLink)}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function rulesCopy(locale: GuideLocale): GuideCopy {
  const m = mapUrl(locale);
  const mBins = mapUrl(locale, 'bins=1');
  const mDropoff = mapUrl(locale, 'dropoff=1');
  const slug = LOCALE_SLUG[locale];

  switch (locale) {
    case 'zh-TW':
      return {
        title: '台灣倒垃圾規則指南｜雙北專用垃圾袋、資源回收、廚餘分類與罰則',
        description: '完整整理台灣 22 縣市倒垃圾規則：台北市與新北市專用垃圾袋通用規定、資源回收與生熟廚餘分類、垃圾車與回收車怎麼丟，以及路邊垃圾桶禁止丟家用垃圾罰則。',
        h1: '台灣倒垃圾規則指南：專用垃圾袋、資源回收與廚餘分類',
        lead: '台灣採「垃圾不落地」制度，多數地區須配合垃圾車抵達時間親自丟垃圾，並分成「一般垃圾、資源回收、廚餘」三類。以下整理全台 22 縣市的專用垃圾袋規定與分類重點。',
        ctaMap: '開啟互動垃圾車地圖查詢站點',
        ctaWelcome: '新手圖解介紹頁',
        updatedLabel: '最後更新',
        langNavLabel: '切換語言',
        homeLabel: '垃圾車地圖',
        hubLabel: '倒垃圾指南',
        otherGuideLabel: '延伸閱讀',
        otherGuideTitle: '錯過垃圾車、週三週日停收、過年與颱風天怎麼辦？',
        disclaimer: '以上規則依各縣市環保局現行公告整理，實際執行與特定回收品項分類請以當地清潔隊公告為準。',
        faqHeading: '常見問題',
        sections: [
          {
            heading: '一、哪些縣市要買專用垃圾袋？（雙北專用袋可互用）',
            html: `<p>全台 22 縣市中，目前只有<strong>台北市</strong>與<strong>新北市</strong>實施垃圾費隨袋徵收，一般垃圾必須裝在政府核發的專用垃圾袋（或帶有環保兩用袋標章的購物袋）裡；其餘 20 個縣市使用一般垃圾袋即可（建議使用透明或半透明袋，方便清潔隊員檢查是否混入回收物）。</p>
<ul>
<li><strong>雙北專用垃圾袋互相通用：</strong>台北市與新北市的專用垃圾袋與環保兩用袋已全面互收，住在雙北交界或搬家時不需要重買。</li>
<li><strong>哪裡買：</strong>四大超商（7-ELEVEN、全家、萊爾富、OK）、全聯、家樂福、大潤發與美廉社皆可購買；常見容量有 3L、5L、14L、25L、33L、76L、120L。</li>
<li><strong>資源回收與廚餘不用專用袋：</strong>只有「一般垃圾」需要專用垃圾袋，資源回收與廚餘免費收運。</li>
</ul>
${cityBagTable(locale)}`,
          },
          {
            heading: '二、一般垃圾、資源回收、廚餘三分類怎麼丟？',
            html: `<ul>
<li><strong>黃色垃圾車（一般垃圾）：</strong>裝袋綁緊後直接投入後車斗。切勿混入高壓瓶罐（瓦斯罐、殺蟲劑）、行動電源、鋰電池或玻璃，避免壓縮起火或割傷清潔人員。</li>
<li><strong>白色／藍綠色資源回收車：</strong>通常緊跟在垃圾車後方，或於固定星期出勤（各站點回收日可在<a href="${m}" data-open-map="${slug}">互動地圖</a>或各縣市時間表查詢）。容器先簡單沖洗壓扁，紙類與紙箱拆平綁好。</li>
<li><strong>廚餘桶（掛在垃圾車後方）：</strong>請把廚餘直接倒入桶內，<strong>塑膠袋不要一起丟進去</strong>。部分縣市會區分「養豬廚餘（熟廚餘）」與「堆肥廚餘（生廚餘／果皮菜葉／骨頭貝殼）」，依現場桶身標示倒入即可。</li>
</ul>`,
          },
          {
            heading: '三、路邊公共垃圾桶不能丟家用垃圾（最高罰 6,000 元）',
            html: `<p>路邊、捷運出口與公車站旁的行人專用清潔箱只收行人隨手產生的小型垃圾；<strong>嚴禁投入家用垃圾</strong>，依《廢棄物清理法》最高可處新臺幣 6,000 元罰鍰。</p>
<p>外出時需要找路邊垃圾桶，可看<a href="/bins/taipei/">台北市公共垃圾桶位置</a>或直接<a href="${mBins}" data-open-map="${slug}">在地圖開啟垃圾桶圖層</a>；若錯過垃圾車想自行丟家用垃圾，台北市可改送<a href="/dropoff/taipei/">清潔隊限時收受點</a>（<a href="${mDropoff}" data-open-map="${slug}">地圖查看開放中站點</a>）。</p>`,
          },
        ],
        faq: [
          ['台北市與新北市的專用垃圾袋可以通用嗎？', '可以。台北市與新北市的專用垃圾袋與環保兩用袋已互相通用，兩市垃圾車與清潔隊限時收受點皆可收受。'],
          ['資源回收需要用專用垃圾袋嗎？', '不需要。即使在台北市與新北市，也只有一般垃圾需要使用專用垃圾袋；資源回收與廚餘皆免用專用袋。'],
          ['超商賣的環保兩用袋可以當垃圾袋嗎？', '可以。在台北市或新北市超商購買印有專用垃圾袋防偽標章的「環保兩用袋」，購物後就能直接拿來裝一般垃圾交給雙北垃圾車。'],
          ['大型家具或家電要怎麼丟？', '切勿隨意棄置在路邊或直接交給夜間垃圾車。請先致電當地清潔隊或撥打各縣市 1999 市民專線預約免費清運，並於約定時間放到指定地點。'],
        ],
      };

    case 'en':
      return {
        title: 'Taiwan Garbage Truck Rules Guide | Official Bags, Recycling & Sorting',
        description: 'How to throw away trash in Taiwan across all 22 cities & counties: where official pay-as-you-throw bags are required (Taipei & New Taipei), recycling & food-scrap rules, and street bin fines.',
        h1: 'Taiwan Garbage & Recycling Rules: Bags, Sorting, and Fines',
        lead: 'Taiwan uses a “keep trash off the ground” system: residents bring sorted waste directly to musical garbage trucks. Here is the complete breakdown of bag requirements across all 22 cities and counties, plus recycling and food-scrap rules.',
        ctaMap: 'Open the interactive map',
        ctaWelcome: 'Illustrated first-timer’s guide',
        updatedLabel: 'Last updated',
        langNavLabel: 'Language',
        homeLabel: 'Garbage Truck Map',
        hubLabel: 'Guides',
        otherGuideLabel: 'Next guide',
        otherGuideTitle: 'Missed the truck? Rest days, Lunar New Year & typhoon rules',
        disclaimer: 'Rules reflect current municipal Environmental Protection Bureau notices. Always follow local sanitation crew instructions for specific recycling items.',
        faqHeading: 'Frequently Asked Questions',
        sections: [
          {
            heading: '1. Which cities require official trash bags?',
            html: `<p>Out of Taiwan’s 22 cities and counties, only <strong>Taipei City</strong> and <strong>New Taipei City</strong> require government-issued pay-as-you-throw bags for general garbage. The other 20 cities and counties accept regular plastic bags (clear or translucent bags are recommended so crews can verify sorting).</p>
<ul>
<li><strong>Taipei &amp; New Taipei bags are mutually accepted:</strong> You can use a Taipei official bag in New Taipei and vice versa.</li>
<li><strong>Where to buy:</strong> Any 7-ELEVEN, FamilyMart, Hi-Life, OK Mart, PX Mart, or Carrefour (ask at the counter for 專用垃圾袋 / <em>zhuānyòng lèsè dài</em>). Dual-use shopping bags sold at checkout in Taipei/New Taipei also count as official garbage bags.</li>
<li><strong>Recycling &amp; food scraps are free:</strong> Official bags are only required for general garbage—never for recycling or food scraps.</li>
</ul>
${cityBagTable(locale)}`,
          },
          {
            heading: '2. How to sort the 3 streams at the truck',
            html: `<ul>
<li><strong>General garbage (yellow truck):</strong> Tie the bag tightly and toss it into the back compactor. Never put pressurized spray cans, butane canisters, lithium batteries, power banks, or broken glass into general garbage—they can cause compactor fires or injuries.</li>
<li><strong>Recycling (white / teal truck):</strong> Usually follows right behind the yellow truck, or runs on scheduled weekdays (check your stop on the <a href="${m}" data-open-map="${slug}">interactive map</a>). Rinse containers, flatten cardboard, and hand batteries/light bulbs separately to the crew.</li>
<li><strong>Food scraps (bins hanging on the back of the yellow truck):</strong> Pour food scraps straight into the bins—<strong>do not throw the plastic bag inside</strong>. Some cities separate cooked food scraps from raw peels/bones; check the label on each barrel.</li>
</ul>`,
          },
          {
            heading: '3. Public street bins: small litter only (fines up to NT$6,000)',
            html: `<p>Sidewalk bins at bus stops and MRT exits are strictly for small pedestrian litter. Dumping household trash in public bins is illegal under the Waste Disposal Act and carries fines up to <strong>NT$6,000</strong>.</p>
<p>Looking for a pedestrian bin in Taipei? Check the <a href="/bins/taipei/">Taipei street bins list</a> or <a href="${mBins}" data-open-map="${slug}">turn on the bin layer on the map</a>. Missed the truck with household trash in Taipei? Bring it to a <a href="/dropoff/taipei/">sanitation-team drop-off site</a> (<a href="${mDropoff}" data-open-map="${slug}">see open sites on the map</a>).</p>`,
          },
        ],
        faq: [
          ['Can I use Taipei trash bags in New Taipei (or vice versa)?', 'Yes. Taipei City and New Taipei City officially accept each other’s pay-as-you-throw garbage bags and dual-use shopping bags.'],
          ['Do I need an official bag for recycling?', 'No. Even in Taipei and New Taipei, official bags are only for general garbage. Recycling and food scraps do not require official bags.'],
          ['Where do I buy official garbage bags in Taipei or New Taipei?', 'At any convenience store (7-ELEVEN, FamilyMart, Hi-Life, OK Mart) or supermarket (PX Mart, Carrefour). Ask the cashier for the size you need (3L to 120L).'],
          ['How do I dispose of furniture or large appliances?', 'Never leave bulky items on the curb unannounced. Call your local sanitation team or dial 1999 to schedule a free bulky-waste pickup and place it outside at the agreed time.'],
        ],
      };

    case 'vi':
      return {
        title: 'Hướng dẫn quy định đổ rác ở Đài Loan | Túi rác chuyên dụng, phân loại & mức phạt',
        description: 'Quy định đổ rác tại 22 thành phố & huyện của Đài Loan: nơi bắt buộc mua túi rác chuyên dụng (Đài Bắc & Tân Bắc), cách phân loại rác tái chế, thức ăn thừa và mức phạt bỏ rác gia đình vào thùng công cộng.',
        h1: 'Quy định đổ rác ở Đài Loan: túi chuyên dụng, phân loại rác & lưu ý quan trọng',
        lead: 'Đài Loan áp dụng quy định “rác không chạm đất”: người dân tự mang rác đã phân loại ra xe rác theo giờ cố định. Dưới đây là bảng quy định túi rác của cả 22 thành phố/huyện và cách phân loại 3 nhóm rác.',
        ctaMap: 'Mở bản đồ xe rác tương tác',
        ctaWelcome: 'Hướng dẫn có hình minh họa cho người mới',
        updatedLabel: 'Cập nhật lần cuối',
        langNavLabel: 'Ngôn ngữ',
        homeLabel: 'Bản đồ Xe Rác',
        hubLabel: 'Hướng dẫn',
        otherGuideLabel: 'Xem thêm',
        otherGuideTitle: 'Lỡ xe rác, ngày nghỉ (Thứ 4 & Chủ nhật), Tết & bão thì làm sao?',
        disclaimer: 'Quy định được tổng hợp từ thông báo của Cục Bảo vệ Môi trường các địa phương. Vui lòng tuân theo hướng dẫn thực tế của đội vệ sinh nơi bạn sinh sống.',
        faqHeading: 'Câu hỏi thường gặp',
        sections: [
          {
            heading: '1. Thành phố nào bắt buộc dùng túi rác chuyên dụng?',
            html: `<p>Trong 22 thành phố và huyện ở Đài Loan, chỉ có <strong>TP. Đài Bắc</strong> và <strong>TP. Tân Bắc</strong> bắt buộc dùng túi rác chuyên dụng của chính quyền cho rác thông thường. 20 địa phương còn lại được dùng túi nilon thường (nên dùng túi trong hoặc bán trong để nhân viên dễ kiểm tra phân loại).</p>
<ul>
<li><strong>Túi Đài Bắc &amp; Tân Bắc dùng chung được:</strong> Túi chuyên dụng và túi mua sắm 2 công dụng của Đài Bắc và Tân Bắc được chấp nhận qua lại giữa hai thành phố.</li>
<li><strong>Mua ở đâu:</strong> Tại mọi cửa hàng tiện lợi (7-ELEVEN, FamilyMart, Hi-Life, OK) hoặc siêu thị (PX Mart, Carrefour) — hỏi quầy thu ngân <em>專用垃圾袋</em>.</li>
<li><strong>Rác tái chế và thức ăn thừa miễn phí:</strong> Không cần mua túi chuyên dụng cho rác tái chế hay thức ăn thừa.</li>
</ul>
${cityBagTable(locale)}`,
          },
          {
            heading: '2. Cách phân loại 3 nhóm rác khi ra xe rác',
            html: `<ul>
<li><strong>Xe rác màu vàng (rác thông thường):</strong> Buộc chặt túi rồi ném vào thùng ép phía sau. Tuyệt đối không bỏ bình xịt gas, pin lithium, sạc dự phòng hay thủy tinh sắc nhọn vào rác thường để tránh cháy nổ khi ép rác.</li>
<li><strong>Xe tái chế màu trắng / xanh ngọc:</strong> Thường chạy ngay sau xe rác vàng hoặc chạy theo ngày cố định trong tuần (xem lịch điểm gần bạn trên <a href="${m}" data-open-map="${slug}">bản đồ tương tác</a>). Tráng sơ chai lọ, gấp gọn thùng giấy và đưa riêng pin/bóng đèn cho nhân viên.</li>
<li><strong>Thùng thức ăn thừa (treo sau xe vàng):</strong> Đổ trực tiếp thức ăn thừa vào thùng, <strong>không bỏ cả túi nilon vào thùng</strong>. Một số nơi chia thùng thức ăn chín và vỏ rau củ/xương — xem nhãn trên thùng.</li>
</ul>`,
          },
          {
            heading: '3. Thùng rác công cộng trên phố: không bỏ rác sinh hoạt (phạt tới 6.000 TWD)',
            html: `<p>Thùng rác trên vỉa hè, trạm xe buýt và cửa ra MRT chỉ dành cho rác nhỏ khi đi đường. Bỏ rác sinh hoạt gia đình vào thùng công cộng có thể bị phạt tới <strong>6.000 TWD</strong>.</p>
<p>Cần tìm thùng rác công cộng tại Đài Bắc? Xem <a href="/bins/taipei/">danh sách thùng rác Đài Bắc</a> hoặc <a href="${mBins}" data-open-map="${slug}">bật lớp thùng rác trên bản đồ</a>. Nếu lỡ xe rác ở Đài Bắc, bạn có thể tự mang rác tới <a href="/dropoff/taipei/">điểm tiếp nhận cố định của đội vệ sinh</a> (<a href="${mDropoff}" data-open-map="${slug}">xem điểm đang mở trên bản đồ</a>).</p>`,
          },
        ],
        faq: [
          ['Túi rác chuyên dụng của Đài Bắc có dùng ở Tân Bắc được không?', 'Được. TP. Đài Bắc và TP. Tân Bắc chấp nhận túi rác chuyên dụng và túi mua sắm 2 công dụng của nhau.'],
          ['Rác tái chế có cần cho vào túi rác chuyên dụng không?', 'Không cần. Ngay cả ở Đài Bắc và Tân Bắc, chỉ rác thông thường mới cần túi chuyên dụng; rác tái chế và thức ăn thừa đều miễn phí.'],
          ['Đồ nội thất cũ hoặc đồ điện tử lớn bỏ như thế nào?', 'Không tự ý để ngoài lề đường. Hãy gọi đội vệ sinh địa phương hoặc số 1999 để đặt lịch thu gom miễn phí trước khi mang ra.'],
        ],
      };

    case 'id':
      return {
        title: 'Panduan Aturan Buang Sampah di Taiwan | Kantong Resmi, Daur Ulang & Denda',
        description: 'Aturan buang sampah di 22 kota & kabupaten Taiwan: kota yang wajib kantong resmi (Taipei & New Taipei), cara pilah sampah daur ulang & sisa makanan, serta denda tempat sampah umum.',
        h1: 'Aturan Buang Sampah di Taiwan: Kantong Resmi, Pemilahan & Denda',
        lead: 'Taiwan menerapkan sistem “sampah tidak ditaruh di jalan”: warga membawa sampah terpilah langsung ke truk sampah sesuai jadwal. Berikut panduan aturan kantong untuk seluruh 22 kota/kabupaten dan cara memilah sampah.',
        ctaMap: 'Buka peta truk sampah interaktif',
        ctaWelcome: 'Panduan bergambar untuk pemula',
        updatedLabel: 'Terakhir diperbarui',
        langNavLabel: 'Bahasa',
        homeLabel: 'Peta Truk Sampah',
        hubLabel: 'Panduan',
        otherGuideLabel: 'Panduan berikutnya',
        otherGuideTitle: 'Ketinggalan truk? Aturan hari libur, Imlek & topan',
        disclaimer: 'Aturan disusun berdasarkan pengumuman resmi dinas lingkungan setempat. Ikuti selalu arahan petugas kebersihan di wilayah Anda.',
        faqHeading: 'Pertanyaan Umum',
        sections: [
          {
            heading: '1. Kota mana saja yang wajib memakai kantong sampah resmi?',
            html: `<p>Dari 22 kota dan kabupaten di Taiwan, hanya <strong>Kota Taipei</strong> dan <strong>Kota New Taipei</strong> yang mewajibkan kantong sampah resmi pemerintah untuk sampah umum. 20 kota/kabupaten lainnya boleh memakai kantong plastik biasa (disarankan transparan agar petugas mudah mengecek pemilahan).</p>
<ul>
<li><strong>Kantong Taipei &amp; New Taipei saling berlaku:</strong> Kantong resmi dan kantong belanja dwifungsi Taipei bisa dipakai di New Taipei, begitu pula sebaliknya.</li>
<li><strong>Tempat membeli:</strong> Di semua minimarket (7-ELEVEN, FamilyMart, Hi-Life, OK Mart) atau supermarket (PX Mart, Carrefour) — minta <em>專用垃圾袋</em> di kasir.</li>
<li><strong>Daur ulang &amp; sisa makanan gratis:</strong> Tidak perlu kantong resmi untuk barang daur ulang maupun sisa makanan.</li>
</ul>
${cityBagTable(locale)}`,
          },
          {
            heading: '2. Cara memilah 3 jenis sampah saat truk datang',
            html: `<ul>
<li><strong>Truk kuning (sampah umum):</strong> Ikat rapat kantong lalu masukkan ke bak belakang. Jangan masukkan kaleng semprot bertekanan, tabung gas, baterai litium, power bank, atau pecahan kaca karena bisa memicu kebakaran saat dipadatkan.</li>
<li><strong>Truk putih / hijau toska (daur ulang):</strong> Biasanya mengikuti tepat di belakang truk kuning atau datang pada hari tertentu (cek jadwal titik Anda di <a href="${m}" data-open-map="${slug}">peta interaktif</a>). Bilas wadah minuman, lipat kardus, dan serahkan baterai/lampu secara terpisah.</li>
<li><strong>Tong sisa makanan (digantung di belakang truk kuning):</strong> Tuang sisa makanan langsung ke tong—<strong>jangan buang kantong plastiknya ke dalam tong</strong>. Beberapa kota memisahkan sisa makanan matang dan kulit buah/tulang; cek label tongnya.</li>
</ul>`,
          },
          {
            heading: '3. Tempat sampah umum di trotoar: dilarang untuk sampah rumah tangga (denda s/d NT$6.000)',
            html: `<p>Tempat sampah di halte bus, pintu MRT, dan trotoar hanya untuk sampah kecil pejalan kaki. Membuang sampah rumah tangga di sana melanggar hukum dan dapat didenda hingga <strong>NT$6.000</strong>.</p>
<p>Mencari tempat sampah umum di Taipei? Lihat <a href="/bins/taipei/">daftar tempat sampah Taipei</a> atau <a href="${mBins}" data-open-map="${slug}">aktifkan lapisan tempat sampah di peta</a>. Ketinggalan truk di Taipei? Bawa sampah rumah tangga Anda ke <a href="/dropoff/taipei/">titik setor resmi dinas kebersihan</a> (<a href="${mDropoff}" data-open-map="${slug}">lihat titik yang sedang buka di peta</a>).</p>`,
          },
        ],
        faq: [
          ['Apakah kantong resmi Taipei bisa dipakai di New Taipei?', 'Bisa. Kota Taipei dan New Taipei saling menerima kantong sampah resmi maupun kantong belanja dwifungsi dari kedua kota.'],
          ['Apakah sampah daur ulang perlu kantong resmi?', 'Tidak. Di Taipei dan New Taipei sekalipun, kantong resmi hanya untuk sampah umum; daur ulang dan sisa makanan gratis.'],
          ['Bagaimana cara membuang perabot atau barang elektronik besar?', 'Jangan ditinggalkan begitu saja di pinggir jalan. Hubungi dinas kebersihan setempat atau 1999 untuk menjadwalkan penjemputan gratis.'],
        ],
      };

    case 'th':
      return {
        title: 'คู่มือกฎการทิ้งขยะในไต้หวัน | ถุงขยะทางการ การแยกขยะ และค่าปรับ',
        description: 'สรุปกฎการทิ้งขยะครบ 22 เมืองและมณฑลในไต้หวัน: เมืองที่ต้องใช้ถุงขยะทางการ (ไทเป–นิวไทเป) วิธีแยกขยะรีไซเคิลและเศษอาหาร และโทษปรับเมื่อนำขยะบ้านไปทิ้งถังสาธารณะ',
        h1: 'คู่มือกฎการทิ้งขยะในไต้หวัน: ถุงทางการ การแยกขยะ และข้อควรระวัง',
        lead: 'ไต้หวันใช้ระบบ “ขยะไม่ลงพื้น” โดยผู้อยู่อาศัยต้องนำขยะที่แยกแล้วไปทิ้งที่รถขยะตามเวลา ตารางด้านล่างสรุปกฎถุงขยะทั้ง 22 เมือง/มณฑลและวิธีแยกขยะ 3 ประเภท',
        ctaMap: 'เปิดแผนที่รถขยะแบบโต้ตอบ',
        ctaWelcome: 'คู่มือภาพสำหรับมือใหม่',
        updatedLabel: 'อัปเดตล่าสุด',
        langNavLabel: 'ภาษา',
        homeLabel: 'แผนที่รถขยะ',
        hubLabel: 'คู่มือ',
        otherGuideLabel: 'คู่มือถัดไป',
        otherGuideTitle: 'ตกรถขยะ วันหยุด (พุธ–อาทิตย์) ตรุษจีน และพายุไต้ฝุ่นทำอย่างไร?',
        disclaimer: 'ข้อมูลอ้างอิงจากประกาศของสำนักงานสิ่งแวดล้อมแต่ละเมือง กรุณาปฏิบัติตามคำแนะนำของเจ้าหน้าที่เก็บขยะในพื้นที่ของคุณ',
        faqHeading: 'คำถามที่พบบ่อย',
        sections: [
          {
            heading: '1. เมืองไหนต้องซื้อถุงขยะทางการ?',
            html: `<p>จากทั้งหมด 22 เมืองและมณฑลในไต้หวัน มีเพียง <strong>เมืองไทเป</strong> และ <strong>เมืองนิวไทเป</strong> ที่บังคับใช้ถุงขยะทางการของรัฐบาลสำหรับขยะทั่วไป ส่วนอีก 20 เมือง/มณฑลสามารถใช้ถุงพลาสติกทั่วไปได้ (แนะนำถุงใสหรือกึ่งโปร่งแสงเพื่อให้เจ้าหน้าที่ตรวจการแยกขยะได้)</p>
<ul>
<li><strong>ถุงไทเปและนิวไทเปใช้ร่วมกันได้:</strong> สามารถนำถุงทางการและถุงช้อปปิ้งแบบใช้สองต่อของทั้งสองเมืองมาใช้สลับกันได้</li>
<li><strong>ซื้อได้ที่ไหน:</strong> ร้านสะดวกซื้อทุกแห่ง (7-ELEVEN, FamilyMart, Hi-Life, OK Mart) และซูเปอร์มาร์เก็ต (PX Mart, Carrefour) โดยแจ้งแคชเชียร์ว่า <em>專用垃圾袋</em></li>
<li><strong>รีไซเคิลและเศษอาหารฟรี:</strong> ไม่ต้องใส่ถุงทางการสำหรับขยะรีไซเคิลและเศษอาหาร</li>
</ul>
${cityBagTable(locale)}`,
          },
          {
            heading: '2. วิธีแยกขยะ 3 ประเภทเมื่อรถขยะมา',
            html: `<ul>
<li><strong>รถสีเหลือง (ขยะทั่วไป):</strong> มัดปากถุงให้แน่นแล้วโยนเข้าท้ายรถ ห้ามทิ้งกระป๋องสเปรย์ แก๊สกระป๋อง แบตเตอรี่ลิเธียม พาวเวอร์แบงก์ หรือเศษแก้วลงในขยะทั่วไปเพราะอาจเกิดไฟไหม้ขณะบีบอัด</li>
<li><strong>รถสีขาว / เขียวมิ้นต์ (รีไซเคิล):</strong> มักวิ่งตามหลังรถเหลืองหรือมาตามวันประจำสัปดาห์ (เช็กวันเก็บของจุดใกล้คุณบน<a href="${m}" data-open-map="${slug}">แผนที่แบบโต้ตอบ</a>) ล้างภาชนะให้สะอาด พับกล่องกระดาษ และแยกส่งแบตเตอรี่/หลอดไฟให้เจ้าหน้าที่</li>
<li><strong>ถังเศษอาหาร (แขวนท้ายรถเหลือง):</strong> เทเศษอาหารลงถังโดยตรง <strong>ห้ามทิ้งถุงพลาสติกลงไปในถัง</strong> บางพื้นที่แยกเศษอาหารปรุงสุกกับเปลือกผลไม้/กระดูก ให้ดูป้ายบนถัง</li>
</ul>`,
          },
          {
            heading: '3. ถังขยะสาธารณะริมถนน: ห้ามทิ้งขยะครัวเรือน (ปรับสูงสุด 6,000 TWD)',
            html: `<p>ถังขยะตามทางเท้า ป้ายรถเมล์ และทางออก MRT มีไว้สำหรับขยะชิ้นเล็กของคนเดินเท้าเท่านั้น การนำขยะครัวเรือนไปทิ้งมีโทษปรับสูงสุด <strong>6,000 TWD</strong></p>
<p>ต้องการหาถังขยะริมถนนในไทเป ดู<a href="/bins/taipei/">รายชื่อถังขยะสาธารณะไทเป</a>หรือ<a href="${mBins}" data-open-map="${slug}">เปิดชั้นข้อมูลถังขยะบนแผนที่</a> หากตกรถขยะในไทเป สามารถนำขยะบ้านไปส่งที่<a href="/dropoff/taipei/">จุดรับขยะตามเวลาของเขต</a> (<a href="${mDropoff}" data-open-map="${slug}">ดูจุดที่เปิดอยู่ตอนนี้บนแผนที่</a>)</p>`,
          },
        ],
        faq: [
          ['ถุงขยะทางการของไทเปใช้ที่นิวไทเปได้ไหม?', 'ได้ เมืองไทเปและนิวไทเปรับถุงขยะทางการและถุงช้อปปิ้งสองต่อของกันและกัน'],
          ['ขยะรีไซเคิลต้องใส่ถุงขยะทางการหรือไม่?', 'ไม่ต้อง แม้ในไทเปและนิวไทเป ถุงทางการใช้กับขยะทั่วไปเท่านั้น ขยะรีไซเคิลและเศษอาหารไม่เสียค่าถุง'],
          ['เฟอร์นิเจอร์หรือเครื่องใช้ไฟฟ้าขนาดใหญ่ทิ้งอย่างไร?', 'ห้ามนำไปวางริมถนนเอง กรุณาโทรติดต่อหน่วยเก็บขยะในพื้นที่หรือสายด่วน 1999 เพื่อนัดรับฟรีล่วงหน้า'],
        ],
      };
  }
}

function holidaysCopy(locale: GuideLocale): GuideCopy {
  const m = mapUrl(locale);
  const mDropoff = mapUrl(locale, 'dropoff=1');
  const slug = LOCALE_SLUG[locale];

  switch (locale) {
    case 'zh-TW':
      return {
        title: '錯過垃圾車、週三週日停收、過年與颱風天怎麼辦？台灣垃圾清運指南',
        description: '錯過垃圾車或遇到週三週日停收怎麼丟垃圾？整理台北市清潔隊限時收受點、台中／新北／高雄定點垃圾車，以及農曆春節（過年）、國定假日與颱風停班停課時的清運原則。',
        h1: '錯過垃圾車、停收日、過年與颱風天怎麼辦？',
        lead: '台灣多數縣市週三與週日沒有夜間垃圾車，遇到農曆春節或颱風停班停課也會調整清運。以下整理錯過垃圾車時的替代方案，以及連假與天災時的標準規則。',
        ctaMap: '開啟地圖查看今天哪些站點有收',
        ctaWelcome: '新手圖解介紹頁',
        updatedLabel: '最後更新',
        langNavLabel: '切換語言',
        homeLabel: '垃圾車地圖',
        hubLabel: '倒垃圾指南',
        otherGuideLabel: '延伸閱讀',
        otherGuideTitle: '台灣倒垃圾規則：專用垃圾袋、資源回收與廚餘分類',
        disclaimer: '農曆春節、國定假日與颱風停收安排每年依各縣市政府最新公告為準；本站會標示已查證的假日異動，但無法即時反映臨時停收或加班車。',
        faqHeading: '常見問題',
        sections: [
          {
            heading: '一、錯過垃圾車或週三、週日停收怎麼辦？',
            html: `<ul>
<li><strong>台北市（清潔隊限時收受點）：</strong>台北市環保局設有 30 多處清潔隊「限時收受點」，許多據點開到晚上 23:00，週三、週日也能送交（部分僅開到下午，另有週三、週日晚間廚餘專用收受點）。詳見<a href="/dropoff/taipei/">台北市垃圾自行送交地點與開放時間</a>，或直接<a href="${mDropoff}" data-open-map="${slug}">在地圖查看目前開放中的站點</a>。</li>
<li><strong>其他縣市（定點垃圾車／定時定點收運）：</strong><a href="/taichung/">台中市</a>、<a href="/new-taipei/">新北市</a>、<a href="/kaohsiung/">高雄市</a>等縣市設有「定點垃圾車」，車輛會在指定地點停留 10–30 分鐘以上，上班族可改在清晨或午間定點倒垃圾。</li>
<li><strong>查看附近較晚的車次：</strong>打開<a href="${m}" data-open-map="${slug}">互動垃圾車地圖</a>，當天有收運且尚未到站的點會亮起並倒數計時，今日停收的點則顯示灰階；各縣市固定休息日總覽請見<a href="/live/">各縣市垃圾車動態與休息日總覽</a>。</li>
</ul>`,
          },
          {
            heading: '二、農曆春節（過年）垃圾車怎麼收？',
            html: `<p>雖然每年各縣市環保局都會公布細部時刻表，但全台春節清運大多遵循以下慣例：</p>
<ul>
<li><strong>小年夜與除夕：</strong>多數縣市會加開日間清運班次（除夕通常收到下午，夜間停收），讓民眾完成年前大掃除。</li>
<li><strong>初一至初三：</strong>全台絕大多數縣市的沿街垃圾車<strong>停收 3 天</strong>（台北市部分限時收受點與部分縣市定點專區可能有限時開放，出發前請務必確認公告）。</li>
<li><strong>初四或初五開工：</strong>多數直轄市於初四恢復清運（資源回收車部分縣市可能於初五才恢復），實際日期請於每年 1 月底查詢各縣市環保局春節清運公告。</li>
</ul>`,
          },
          {
            heading: '三、國定假日與颱風天有垃圾車嗎？',
            html: `<ul>
<li><strong>一般國定假日（元旦、228、清明、端午、中秋、國慶）：</strong>多數都會區只要不是原本的週三或週日休息日，垃圾車仍照常收運；但台中市元旦改為定時定點、台南市元旦停收，部分鄉鎮市也會調整。請先看<a href="/holiday/">各縣市假日收運整理</a>與當地清潔隊公告。</li>
<li><strong>颱風停班停課：</strong>只要縣市政府宣布「停止上班上課」，為確保清潔隊員與民眾安全，當天通常全面<strong>暫停垃圾收運</strong>（包含夜間車次與限時收受點）。颱風過後若累積大量垃圾，環保局通常會公告隔日加派清運或加班車。</li>
<li><strong>千萬別把垃圾丟進路邊垃圾桶：</strong>連假或颱風停收期間，行人清潔箱仍嚴禁投入家用垃圾，違者最高罰 6,000 元。</li>
</ul>`,
          },
        ],
        faq: [
          ['週三、週日全台灣都沒有垃圾車嗎？', '不一定。台北市、基隆市、高雄市全市固定週三與週日停收；新北市、台中市、台南市與各縣市則依路線與鄉鎮市不同，部分站點週三仍有收運。可到各縣市時間表或 /live/ 查看。'],
          ['過年期間初一到初三可以丟垃圾嗎？', '初一至初三全台幾乎都停收沿街垃圾車。部分縣市會開放有限的定點收受處，建議除夕下午前清完，或查詢當地環保局當年度春節公告。'],
          ['颱風天宣布停班停課會有垃圾車嗎？', '通常不會。宣布停班停課時，各縣市為安全考量多半全面停收垃圾與回收，並於解除警報後公告恢復清運時間。'],
        ],
      };

    case 'en':
      return {
        title: 'Missed Taiwan’s Garbage Truck? Rest Days, Lunar New Year & Typhoon Rules',
        description: 'What to do when you miss the garbage truck in Taiwan or on Wednesday/Sunday rest days: Taipei drop-off stations, fixed-point trucks, Lunar New Year schedules, and typhoon suspensions.',
        h1: 'Missed the Truck? Rest Days, Holidays & Typhoons in Taiwan',
        lead: 'Most Taiwanese cities skip garbage collection on Wednesdays and Sundays, and schedules shift during Lunar New Year and typhoons. Here is where you can legally drop off household trash and what to expect on holidays.',
        ctaMap: 'Check which stops run today on the map',
        ctaWelcome: 'Illustrated first-timer’s guide',
        updatedLabel: 'Last updated',
        langNavLabel: 'Language',
        homeLabel: 'Garbage Truck Map',
        hubLabel: 'Guides',
        otherGuideLabel: 'Related guide',
        otherGuideTitle: 'Taiwan trash rules: official bags, recycling & food scraps',
        disclaimer: 'Holiday and typhoon changes are announced by each city’s Environmental Protection Bureau. The map marks holiday changes we have confirmed, but does not reflect emergency suspensions in real time.',
        faqHeading: 'Frequently Asked Questions',
        sections: [
          {
            heading: '1. What to do if you miss the truck (or on Wed & Sun)',
            html: `<ul>
<li><strong>Taipei City (sanitation-team drop-off sites):</strong> Taipei operates 30+ timed drop-off stations (限時收受點)—many open until 23:00 daily, plus dedicated Wed/Sun food-scrap points. See the full <a href="/dropoff/taipei/">Taipei drop-off locations &amp; hours</a> or <a href="${mDropoff}" data-open-map="${slug}">view open sites on the map</a>.</li>
<li><strong>Other cities (fixed-point trucks / 定點垃圾車):</strong> Cities like <a href="/taichung/">Taichung</a>, <a href="/new-taipei/">New Taipei</a>, and <a href="/kaohsiung/">Kaohsiung</a> run fixed-point trucks that park for 10–30+ minutes in the morning or daytime, so you don’t have to chase an evening truck.</li>
<li><strong>Check later stops nearby:</strong> Open the <a href="${m}" data-open-map="${slug}">interactive map</a>—stops running today show countdowns while off-day stops appear greyed out. See all 22 cities’ regular rest days on the <a href="/live/">live &amp; rest-day overview</a>.</li>
</ul>`,
          },
          {
            heading: '2. Lunar New Year (Chinese New Year) collection',
            html: `<p>Exact schedules are announced by each city every January, but Taiwan follows a consistent holiday pattern:</p>
<ul>
<li><strong>New Year’s Eve (除夕):</strong> Extra daytime collection runs are added (usually ending in the afternoon; no evening trucks).</li>
<li><strong>Days 1–3 of Lunar New Year (初一–初三):</strong> Regular curbside garbage trucks stop across almost all of Taiwan for 3 days.</li>
<li><strong>Day 4 or 5 (初四 / 初五):</strong> Most major cities resume general garbage collection on Day 4 (recycling may resume on Day 4 or 5 depending on the city).</li>
</ul>`,
          },
          {
            heading: '3. National holidays & typhoons',
            html: `<ul>
<li><strong>Regular national holidays:</strong> Major cities generally collect as normal on public holidays unless the holiday falls on a regular Wednesday or Sunday rest day. Some cities and townships differ (on 1 January 2027 Taichung switches to fixed points and Tainan pauses): see <a href="/holiday/">holiday collection by city</a> (Chinese) and local notices.</li>
<li><strong>Typhoon work/school closures (停班停課):</strong> When a city declares a typhoon closure, garbage trucks and drop-off stations normally suspend service for crew safety and resume once the storm passes.</li>
<li><strong>Never use street bins for household trash:</strong> Even during holidays or typhoons, dumping household garbage in pedestrian street bins can bring a fine up to NT$6,000.</li>
</ul>`,
          },
        ],
        faq: [
          ['Do all Taiwan cities stop garbage trucks on Wednesday and Sunday?', 'Not all. Taipei, Keelung, and Kaohsiung are off citywide on Wed & Sun; in New Taipei, Taichung, Tainan, and most counties, rest days vary by route or stop. Check the map to see if your stop runs today.'],
          ['Is there garbage collection during Lunar New Year?', 'Usually extra daytime runs on New Year’s Eve, stopped for Days 1–3, and resuming on Day 4 or 5. Always verify your city’s official announcement in late January.'],
          ['Do garbage trucks run during a typhoon day off?', 'Generally no. When work and school are suspended for a typhoon, curbside garbage collection is also suspended until safe conditions return.'],
        ],
      };

    case 'vi':
      return {
        title: 'Lỡ xe rác, ngày nghỉ (Thứ 4 & CN), Tết & bão ở Đài Loan thì làm sao?',
        description: 'Cách xử lý khi lỡ xe rác hoặc gặp ngày nghỉ thứ 4/Chủ nhật ở Đài Loan: điểm tiếp nhận cố định tại Đài Bắc, xe rác điểm cố định ở Đài Trung/Tân Bắc/Cao Hùng, lịch nghỉ Tết và ngày bão.',
        h1: 'Lỡ xe rác, ngày nghỉ, Tết Nguyên đán & bão ở Đài Loan',
        lead: 'Nhiều thành phố ở Đài Loan nghỉ thu rác vào Thứ 4 và Chủ nhật, đồng thời điều chỉnh lịch vào dịp Tết hoặc khi có bão. Dưới đây là các cách đổ rác hợp pháp khi lỡ chuyến và quy tắc ngày lễ.',
        ctaMap: 'Xem trên bản đồ hôm nay điểm nào có xe rác',
        ctaWelcome: 'Hướng dẫn có hình minh họa',
        updatedLabel: 'Cập nhật lần cuối',
        langNavLabel: 'Ngôn ngữ',
        homeLabel: 'Bản đồ Xe Rác',
        hubLabel: 'Hướng dẫn',
        otherGuideLabel: 'Xem thêm',
        otherGuideTitle: 'Quy định đổ rác: túi chuyên dụng, phân loại & mức phạt',
        disclaimer: 'Lịch nghỉ Tết, ngày lễ và ngày bão phụ thuộc thông báo chính thức hàng năm của từng thành phố. Bản đồ hiển thị theo lịch cố định hàng tuần.',
        faqHeading: 'Câu hỏi thường gặp',
        sections: [
          {
            heading: '1. Lỡ xe rác hoặc gặp ngày nghỉ Thứ 4 & Chủ nhật thì làm sao?',
            html: `<ul>
<li><strong>TP. Đài Bắc (điểm tiếp nhận của đội vệ sinh):</strong> Đài Bắc có hơn 30 điểm tiếp nhận theo khung giờ (nhiều nơi mở tới 23:00 mỗi ngày, cộng thêm điểm thu thức ăn thừa tối Thứ 4 &amp; Chủ nhật). Xem <a href="/dropoff/taipei/">danh sách điểm tiếp nhận tại Đài Bắc</a> hoặc <a href="${mDropoff}" data-open-map="${slug}">xem điểm đang mở trên bản đồ</a>.</li>
<li><strong>Các thành phố khác (xe rác điểm cố định / 定點):</strong> <a href="/taichung/">Đài Trung</a>, <a href="/new-taipei/">Tân Bắc</a>, <a href="/kaohsiung/">Cao Hùng</a> có các điểm xe rác đỗ cố định 10–30 phút vào buổi sáng hoặc trưa để người đi làm tiện đổ rác.</li>
<li><strong>Tìm chuyến muộn hơn gần nhà:</strong> Mở <a href="${m}" data-open-map="${slug}">bản đồ tương tác</a> — điểm có xe hôm nay sẽ hiển thị đếm ngược, điểm nghỉ hôm nay hiện màu xám.</li>
</ul>`,
          },
          {
            heading: '2. Lịch xe rác dịp Tết Nguyên đán',
            html: `<ul>
<li><strong>Ngày 30 Tết (Giao thừa):</strong> Thường tăng cường chuyến ban ngày (kết thúc buổi chiều, tối nghỉ) để dọn nhà đón Tết.</li>
<li><strong>Mùng 1 đến Mùng 3 Tết:</strong> Hầu hết các thành phố <strong>nghỉ thu rác 3 ngày</strong>.</li>
<li><strong>Mùng 4 hoặc Mùng 5:</strong> Phần lớn thành phố lớn thu gom trở lại từ Mùng 4 (xe tái chế có nơi hoạt động lại từ Mùng 5). Hãy xem thông báo địa phương trước Tết.</li>
</ul>`,
          },
          {
            heading: '3. Ngày lễ quốc gia & ngày bão',
            html: `<ul>
<li><strong>Ngày lễ thông thường:</strong> Đa số thành phố lớn vẫn thu rác bình thường nếu không trùng ngày nghỉ cố định (Thứ 4 / Chủ nhật), nhưng một số huyện có thể nghỉ — nên kiểm tra trước.</li>
<li><strong>Ngày bão nghỉ làm/nghỉ học (停班停課):</strong> Khi chính quyền thông báo nghỉ bão, xe rác thường <strong>tạm ngừng hoàn toàn</strong> để đảm bảo an toàn và sẽ thu bù sau khi bão tan.</li>
<li><strong>Không bỏ rác nhà vào thùng công cộng:</strong> Kể cả dịp lễ hay bão, bỏ rác gia đình vào thùng rác vỉa hè vẫn có thể bị phạt tới 6.000 TWD.</li>
</ul>`,
          },
        ],
        faq: [
          ['Thứ 4 và Chủ nhật toàn Đài Loan đều không có xe rác phải không?', 'Không hẳn. Đài Bắc, Cơ Long và Cao Hùng nghỉ toàn thành phố vào Thứ 4 & CN; còn Tân Bắc, Đài Trung, Đài Nam và các huyện khác tùy từng tuyến. Hãy kiểm tra trên bản đồ.'],
          ['Ngày bão được nghỉ làm thì xe rác có chạy không?', 'Thường là không. Khi có lệnh nghỉ làm nghỉ học vì bão, xe rác sẽ tạm dừng cho đến khi an toàn.'],
        ],
      };

    case 'id':
      return {
        title: 'Ketinggalan Truk Sampah, Hari Libur, Imlek & Topan di Taiwan',
        description: 'Solusi saat ketinggalan truk sampah atau hari libur Rabu/Minggu di Taiwan: titik setor Taipei, truk titik tetap (定點), jadwal Tahun Baru Imlek, dan aturan saat topan.',
        h1: 'Ketinggalan Truk Sampah, Hari Libur, Imlek & Topan di Taiwan',
        lead: 'Sebagian besar kota di Taiwan meliburkan truk sampah setiap Rabu dan Minggu, serta mengubah jadwal saat Imlek dan topan. Berikut tempat buang sampah legal dan pola jadwal libur.',
        ctaMap: 'Cek di peta titik mana yang beroperasi hari ini',
        ctaWelcome: 'Panduan bergambar untuk pemula',
        updatedLabel: 'Terakhir diperbarui',
        langNavLabel: 'Bahasa',
        homeLabel: 'Peta Truk Sampah',
        hubLabel: 'Panduan',
        otherGuideLabel: 'Panduan terkait',
        otherGuideTitle: 'Aturan buang sampah: kantong resmi, daur ulang & sisa makanan',
        disclaimer: 'Jadwal Imlek, hari libur nasional, dan penangguhan akibat topan mengikuti pengumuman resmi dinas lingkungan setempat. Peta menampilkan jadwal mingguan reguler.',
        faqHeading: 'Pertanyaan Umum',
        sections: [
          {
            heading: '1. Solusi jika ketinggalan truk atau hari libur Rabu & Minggu',
            html: `<ul>
<li><strong>Kota Taipei (titik setor resmi):</strong> Taipei menyediakan 30+ lokasi setor dinas kebersihan (banyak yang buka hingga pukul 23:00, plus titik sisa makanan khusus Rabu &amp; Minggu). Lihat <a href="/dropoff/taipei/">daftar titik setor Taipei</a> atau <a href="${mDropoff}" data-open-map="${slug}">lihat titik yang buka di peta</a>.</li>
<li><strong>Kota lain (truk titik tetap / 定點):</strong> <a href="/taichung/">Taichung</a>, <a href="/new-taipei/">New Taipei</a>, dan <a href="/kaohsiung/">Kaohsiung</a> memiliki truk titik tetap yang berhenti 10–30 menit di pagi/siang hari.</li>
<li><strong>Cek rute lebih malam di sekitar Anda:</strong> Buka <a href="${m}" data-open-map="${slug}">peta interaktif</a> — titik yang beroperasi hari ini menampilkan hitungan mundur, sedangkan titik libur berwarna abu-abu.</li>
</ul>`,
          },
          {
            heading: '2. Jadwal truk sampah saat Tahun Baru Imlek',
            html: `<ul>
<li><strong>Malam Imlek (除夕):</strong> Biasanya ada tambahan rute pagi/siang (selesai sore hari, malam libur).</li>
<li><strong>Hari ke-1 s/d ke-3 Imlek (初一–初三):</strong> Truk sampah keliling di hampir seluruh Taiwan <strong>libur selama 3 hari</strong>.</li>
<li><strong>Hari ke-4 atau ke-5:</strong> Sebagian besar kota besar kembali beroperasi mulai hari ke-4. Cek pengumuman resmi kota Anda menjelang Imlek.</li>
</ul>`,
          },
          {
            heading: '3. Hari libur nasional & saat topan',
            html: `<ul>
<li><strong>Hari libur nasional biasa:</strong> Kota besar umumnya tetap mengambil sampah seperti biasa kecuali jatuh pada hari libur rutin (Rabu/Minggu).</li>
<li><strong>Libur topan (停班停課):</strong> Saat pemerintah kota mengumumkan libur kerja/sekolah karena topan, pengangkutan sampah biasanya <strong>dihentikan sementara</strong> demi keselamatan.</li>
<li><strong>Jangan buang sampah rumah ke tempat sampah trotoar:</strong> Tetap dilarang meski saat libur atau topan (denda hingga NT$6.000).</li>
</ul>`,
          },
        ],
        faq: [
          ['Apakah seluruh Taiwan libur truk sampah pada Rabu dan Minggu?', 'Tidak semuanya. Taipei, Keelung, dan Kaohsiung libur se-kota pada Rabu & Minggu; New Taipei, Taichung, Tainan, dan kabupaten lain berbeda tiap rute.'],
          ['Apakah truk sampah beroperasi saat hari libur topan?', 'Umumnya tidak. Saat libur kerja/sekolah karena topan diumumkan, pengangkutan sampah dihentikan sementara hingga kondisi aman.'],
        ],
      };

    case 'th':
      return {
        title: 'ตกรถขยะ วันหยุดพุธ–อาทิตย์ ตรุษจีน และวันพายุไต้ฝุ่นในไต้หวันทำอย่างไร?',
        description: 'วิธีทิ้งขยะเมื่อตกรถหรือตรงกับวันหยุดพุธ–อาทิตย์ในไต้หวัน: จุดรับขยะตามเวลาในไทเป รถขยะจุดประจำในไถจง/นิวไทเป/เกาสง ตารางช่วงตรุษจีน และวันหยุดพายุไต้ฝุ่น',
        h1: 'ตกรถขยะ วันหยุด ตรุษจีน และพายุไต้ฝุ่นในไต้หวัน',
        lead: 'หลายเมืองในไต้หวันงดเก็บขยะวันพุธและวันอาทิตย์ และมีการปรับเวลาในช่วงตรุษจีนหรือพายุไต้ฝุ่น ด้านล่างคือทางเลือกที่ถูกกฎหมายเมื่อตกรถขยะและหลักปฏิบัติในวันหยุด',
        ctaMap: 'เปิดแผนที่ดูจุดที่เก็บขยะวันนี้',
        ctaWelcome: 'คู่มือภาพสำหรับมือใหม่',
        updatedLabel: 'อัปเดตล่าสุด',
        langNavLabel: 'ภาษา',
        homeLabel: 'แผนที่รถขยะ',
        hubLabel: 'คู่มือ',
        otherGuideLabel: 'คู่มือที่เกี่ยวข้อง',
        otherGuideTitle: 'กฎการทิ้งขยะ: ถุงทางการ การแยกขยะ และค่าปรับ',
        disclaimer: 'ตารางช่วงตรุษจีน วันหยุดราชการ และพายุไต้ฝุ่นขึ้นอยู่กับประกาศทางการของแต่ละเมือง แผนที่แสดงผลตามตารางประจำสัปดาห์',
        faqHeading: 'คำถามที่พบบ่อย',
        sections: [
          {
            heading: '1. ตกรถขยะ หรือตรงกับวันหยุดพุธ–อาทิตย์ทำอย่างไร?',
            html: `<ul>
<li><strong>เมืองไทเป (จุดรับขยะตามเวลา):</strong> ไทเปมีจุดรับขยะของหน่วยเก็บขยะกว่า 30 แห่ง หลายแห่งเปิดถึง 23:00 น. ทุกวัน พร้อมจุดรับเศษอาหารเฉพาะวันพุธ–อาทิตย์ ดู<a href="/dropoff/taipei/">รายชื่อจุดรับขยะไทเป</a>หรือ<a href="${mDropoff}" data-open-map="${slug}">ดูจุดที่เปิดอยู่ตอนนี้บนแผนที่</a></li>
<li><strong>เมืองอื่น (รถขยะจุดประจำ / 定點):</strong> <a href="/taichung/">ไถจง</a> <a href="/new-taipei/">นิวไทเป</a> และ<a href="/kaohsiung/">เกาสง</a>มีรถขยะจอดประจำจุด 10–30 นาทีช่วงเช้าหรือกลางวัน</li>
<li><strong>เช็กรอบดึกใกล้บ้าน:</strong> เปิด<a href="${m}" data-open-map="${slug}">แผนที่แบบโต้ตอบ</a> จุดที่เก็บวันนี้จะแสดงเวลานับถอยหลัง ส่วนจุดที่หยุดจะเป็นสีเทา</li>
</ul>`,
          },
          {
            heading: '2. ตารางรถขยะช่วงตรุษจีน',
            html: `<ul>
<li><strong>วันไหว้ / คืนสิ้นปี (除夕):</strong> มักเพิ่มรอบเก็บช่วงกลางวัน (มักหยุดช่วงบ่าย งดรอบค่ำ)</li>
<li><strong>วันที่ 1–3 ของตรุษจีน (初一–初三):</strong> รถขยะเกือบทั่วไต้หวัน<strong>หยุดให้บริการ 3 วัน</strong></li>
<li><strong>วันที่ 4 หรือ 5:</strong> เมืองใหญ่ส่วนใหญ่กลับมาเก็บตามปกติในวันที่ 4 กรุณาตรวจสอบประกาศของเมืองก่อนถึงตรุษจีน</li>
</ul>`,
          },
          {
            heading: '3. วันหยุดราชการและวันพายุไต้ฝุ่น',
            html: `<ul>
<li><strong>วันหยุดราชการทั่วไป:</strong> เมืองใหญ่ส่วนใหญ่มักเก็บขยะตามปกติหากไม่ตรงกับวันหยุดประจำสัปดาห์ (พุธ/อาทิตย์)</li>
<li><strong>วันหยุดพายุไต้ฝุ่น (停班停課):</strong> เมื่อทางการประกาศหยุดงานและหยุดเรียนจากไต้ฝุ่น รถขยะมัก<strong>งดให้บริการชั่วคราว</strong>เพื่อความปลอดภัย</li>
<li><strong>ห้ามนำขยะบ้านไปทิ้งถังริมถนน:</strong> แม้ในวันหยุดหรือวันพายุ ยังมีโทษปรับสูงสุด 6,000 TWD</li>
</ul>`,
          },
        ],
        faq: [
          ['วันพุธและวันอาทิตย์ทั้งไต้หวันไม่มีรถขยะใช่ไหม?', 'ไม่ใช่ทั้งหมด ไทเป จีหลง และเกาสงหยุดทั้งเมืองวันพุธและอาทิตย์ แต่นิวไทเป ไถจง ไถหนาน และมณฑลอื่นขึ้นอยู่กับแต่ละเส้นทาง'],
          ['วันหยุดพายุไต้ฝุ่นรถขยะวิ่งไหม?', 'โดยทั่วไปไม่วิ่ง เมื่อประกาศหยุดงาน/หยุดเรียนจากพายุ รถขยะจะงดเก็บชั่วคราวจนกว่าสถานการณ์จะปลอดภัย'],
        ],
      };
  }
}

const GUIDE_STYLE = `<style>
:root{color-scheme:light dark}
body{font:1rem/1.75 system-ui,-apple-system,sans-serif;color:#17212b;background:#fff;max-width:54rem;margin:auto;padding:1.25rem}
a{color:#0756a0}
h1{line-height:1.3;margin:.4rem 0 .75rem}
h2{margin-top:2rem;line-height:1.35}
h3{margin-top:1.25rem;font-size:1.05rem}
.lang-nav{display:flex;flex-wrap:wrap;gap:.5rem .9rem;margin:.75rem 0 1.25rem;font-size:.92rem}
.lang-nav strong{color:inherit}
.cta-row{display:flex;flex-wrap:wrap;gap:.75rem;margin:1.1rem 0 1.5rem}
.cta{display:inline-block;padding:.55rem 1rem;border-radius:.5rem;background:#0756a0;color:#fff;text-decoration:none;font-weight:600}
.cta-sec{display:inline-block;padding:.55rem 1rem;border-radius:.5rem;border:1px solid #cbd5e1;color:inherit;text-decoration:none}
.table-scroll{overflow-x:auto;margin:1rem 0}
table{border-collapse:collapse;width:100%;font-size:.9rem}
th,td{border:1px solid #cbd5e1;padding:.45rem .65rem;text-align:left;vertical-align:top}
th{background:#edf2f7}
.meta{color:#475569;font-size:.9rem}
.card-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr));gap:1rem;margin:1.25rem 0}
.card{border:1px solid #cbd5e1;border-radius:.65rem;padding:1rem 1.15rem}
.card h2{margin:.2rem 0 .5rem;font-size:1.15rem}
footer{margin-top:2.5rem;padding-top:1rem;border-top:1px solid #e2e8f0;font-size:.92rem}
@media(prefers-color-scheme:dark){
  body{color:#e5e7eb;background:#0a0a0a}
  a{color:#60a5fa}
  .cta{background:#2563eb;color:#fff}
  .cta-sec,.card,th,td,footer{border-color:#27272a}
  th{background:#18181b}
  .meta{color:#a1a1aa}
}
</style>`;

function hreflangLinks(slug: GuideSlug): string {
  const alts = GUIDE_LOCALES.map(
    loc => `<link rel="alternate" hreflang="${LOCALE_HTML_LANG[loc]}" href="${ORIGIN}${guidePath(slug, loc)}">`,
  );
  alts.push(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}${guidePath(slug, 'zh-TW')}">`);
  return alts.join('');
}

export function renderGuidePage(slug: GuideSlug, locale: GuideLocale, gaTag = ''): string {
  const copy = slug === 'rules' ? rulesCopy(locale) : holidaysCopy(locale);
  const path = guidePath(slug, locale);
  const otherSlug: GuideSlug = slug === 'rules' ? 'holidays' : 'rules';
  const htmlLang = LOCALE_HTML_LANG[locale];
  const langSlug = LOCALE_SLUG[locale];

  const crumbs = [
    { name: copy.homeLabel, path: '/' },
    { name: copy.hubLabel, path: GUIDE_BASE_PATH },
    { name: copy.h1, path },
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: ORIGIN + c.path })),
      },
      {
        '@type': 'Article',
        headline: copy.h1,
        description: copy.description,
        inLanguage: htmlLang,
        dateModified: GUIDE_UPDATED,
        datePublished: GUIDE_UPDATED,
        mainEntityOfPage: ORIGIN + path,
        author: { '@type': 'Person', name: 'Yukai Huang' },
        publisher: { '@type': 'Organization', name: '垃圾車地圖', url: `${ORIGIN}/` },
      },
      {
        '@type': 'FAQPage',
        inLanguage: htmlLang,
        mainEntity: copy.faq.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  };

  const langNav = GUIDE_LOCALES.map(loc => {
    const label = LOCALE_LABELS[loc].native;
    return loc === locale
      ? `<strong aria-current="page">${esc(label)}</strong>`
      : `<a href="${guidePath(slug, loc)}" hreflang="${LOCALE_HTML_LANG[loc]}">${esc(label)}</a>`;
  }).join(' · ');

  const sectionsHtml = copy.sections
    .map(s => `<section><h2>${esc(s.heading)}</h2>${s.html}</section>`)
    .join('');

  const faqHtml = `<section><h2>${esc(copy.faqHeading)}</h2>${copy.faq
    .map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`)
    .join('')}</section>`;

  const head = `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(copy.title)}</title><meta name="description" content="${esc(copy.description)}"><link rel="canonical" href="${ORIGIN}${path}">${hreflangLinks(slug)}<link rel="alternate" type="text/plain" href="/llms.txt" title="AI 網站指南">${GUIDE_STYLE}<script type="application/ld+json">${safeJson(jsonLd)}</script>${gaTag}</head>`;

  const body = `<body><header><nav aria-label="Breadcrumb"><a href="/">${esc(copy.homeLabel)}</a> › <a href="${GUIDE_BASE_PATH}">${esc(copy.hubLabel)}</a> › <span>${esc(copy.h1)}</span></nav><nav class="lang-nav" aria-label="${esc(copy.langNavLabel)}">${langNav}</nav></header><main><article><h1>${esc(copy.h1)}</h1><p class="meta">${esc(copy.updatedLabel)}：<time datetime="${GUIDE_UPDATED}">${GUIDE_UPDATED}</time></p><p>${esc(copy.lead)}</p><div class="cta-row"><a class="cta" href="${esc(mapUrl(locale))}" data-open-map="${langSlug}">${esc(copy.ctaMap)}</a><a class="cta-sec" href="/welcome/${langSlug}/">${esc(copy.ctaWelcome)}</a></div>${sectionsHtml}${faqHtml}<p><strong>${esc(copy.otherGuideLabel)}：</strong><a href="${guidePath(otherSlug, locale)}">${esc(copy.otherGuideTitle)}</a></p><p class="meta">${esc(copy.disclaimer)}</p></article></main><footer><a href="/">互動垃圾車地圖</a> · <a href="/guide/">倒垃圾規則指南</a> · <a href="/live/">各縣市即時動態</a> · <a href="/dropoff/taipei/">台北市自行送交點</a> · <a href="/bins/">公共垃圾桶位置</a> · <a href="/welcome/">多語言介紹</a> · <a href="/privacy/">隱私權政策</a></footer></body>`;

  return `<!doctype html><html lang="${htmlLang}">${head}${body}</html>`;
}

export function renderGuideHubPage(gaTag = ''): string {
  const path = GUIDE_BASE_PATH;
  const title = '台灣倒垃圾規則指南｜專用垃圾袋、回收分類、停收日與連假清運攻略';
  const description = '台灣倒垃圾完整實用指南：全台 22 縣市專用垃圾袋規定、資源回收與廚餘分類、錯過垃圾車與週三週日停收怎麼辦、春節過年與颱風天清運原則（提供中、英、越、印、泰五語）。';
  const crumbs = [{ name: '垃圾車地圖', path: '/' }, { name: '倒垃圾規則指南', path }];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: ORIGIN + c.path })),
      },
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url: ORIGIN + path,
        inLanguage: 'zh-Hant-TW',
        dateModified: GUIDE_UPDATED,
        isPartOf: { '@id': `${ORIGIN}/#website` },
      },
    ],
  };

  const langLinks = (slug: GuideSlug) =>
    GUIDE_LOCALES.map(loc => `<a href="${guidePath(slug, loc)}" hreflang="${LOCALE_HTML_LANG[loc]}">${esc(LOCALE_LABELS[loc].native)}</a>`).join(' · ');

  const head = `<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${ORIGIN}${path}"><link rel="alternate" type="text/plain" href="/llms.txt" title="AI 網站指南">${GUIDE_STYLE}<script type="application/ld+json">${safeJson(jsonLd)}</script>${gaTag}</head>`;

  const body = `<body><header><nav aria-label="麵包屑"><a href="/">垃圾車地圖</a> › <span>倒垃圾規則指南</span></nav></header><main><h1>台灣倒垃圾規則與實用指南</h1><p>${esc(description)}</p><div class="cta-row"><a class="cta" href="${ORIGIN}/" data-open-map="zh-tw">開啟互動垃圾車地圖</a><a class="cta-sec" href="/live/">各縣市動態與休息日總覽</a></div><div class="card-grid"><section class="card"><h2><a href="${guidePath('rules', 'zh-TW')}">專用垃圾袋、資源回收與廚餘分類</a></h2><p>全台 22 縣市哪些要買專用垃圾袋（雙北通用規則）、垃圾車與回收車怎麼丟、路邊垃圾桶罰則。</p><p class="meta">${langLinks('rules')}</p></section><section class="card"><h2><a href="${guidePath('holidays', 'zh-TW')}">錯過垃圾車、停收日、過年與颱風天怎麼辦</a></h2><p>台北市限時收受點、各縣市定點垃圾車，以及春節除夕至初五、國定假日與颱風停班停課清運原則。</p><p class="meta">${langLinks('holidays')}</p></section></div><section><h2>快速工具入口</h2><ul><li><a href="/live/">各縣市垃圾車即時動態與休息日總覽</a>（新北市、台中市支援官方即時 GPS）</li><li><a href="/dropoff/taipei/">台北市垃圾自行送交地點</a>（清潔隊限時收受點與週三、週日廚餘收受點）</li><li><a href="/bins/taipei/">台北市公共垃圾桶位置</a>（路邊行人專用清潔箱與捷運站／公園場域）</li><li><a href="/welcome/">多語言新手圖解指南</a>（繁中 / EN / ID / VI / TH / FIL / JA / KO）</li></ul></section></main><footer><a href="/">互動垃圾車地圖</a> · <a href="/live/">各縣市即時動態</a> · <a href="/dropoff/taipei/">台北市自行送交點</a> · <a href="/bins/">公共垃圾桶位置</a> · <a href="/welcome/">多語言介紹</a> · <a href="/privacy/">隱私權政策</a></footer></body>`;

  return `<!doctype html><html lang="zh-Hant-TW">${head}${body}</html>`;
}

export function allGuidePages(gaTag: string): { path: string; html: string }[] {
  const pages: { path: string; html: string }[] = [{ path: GUIDE_BASE_PATH, html: renderGuideHubPage(gaTag) }];
  for (const slug of ['rules', 'holidays'] as const) {
    for (const locale of GUIDE_LOCALES) {
      pages.push({ path: guidePath(slug, locale), html: renderGuidePage(slug, locale, gaTag) });
    }
  }
  return pages;
}
