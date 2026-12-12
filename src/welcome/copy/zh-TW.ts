import type { WelcomeCopy } from './types';

export const zhTW: WelcomeCopy = {
  meta: {
    title: '追垃圾車攻略｜台灣垃圾車地圖',
    description:
      '傍晚聽見〈給愛麗絲〉或〈少女的祈禱〉，台灣街頭最道地的日常小遊戲開跑！用垃圾車地圖查詢台北、新北、基隆、桃園、新竹、台中、台南、高雄、宜蘭、彰化、雲林的停靠點與預計到站時間。',
    siteName: '垃圾車地圖',
  },
  skipToContent: '跳至主要內容',
  nav: {
    brand: '垃圾車地圖',
    openMap: '開啟地圖',
    langLabel: '選擇語言',
    toggleThemeLight: '切換為亮色模式',
    toggleThemeDark: '切換為深色模式',
  },
  hero: {
    badge: '台灣限定街頭音樂小遊戲',
    titleLine1: '聽見音樂，',
    titleLine2: '準備出門追垃圾車！',
    subtitle:
      '〈給愛麗絲〉或〈少女的祈禱〉響遍巷口，左鄰右舍拎著垃圾袋準時報到。別再靠運氣碰車了，打開地圖，哪裡停、幾點到，一眼看懂。',
    ctaPrimary: '開啟垃圾車地圖',
    ctaSecondary: '看看地圖長怎樣',
    sceneAriaLabel:
      '插畫：傍晚台灣巷弄裡，黃色垃圾車播放音符前行，後方跟著資源回收車，路旁鄰居提著垃圾袋，後方還有一台夜間機車載著乘客追著垃圾車',
    game: {
      prompt: '先來暖身：把垃圾袋精準丟進車斗！',
      tossButton: '丟出垃圾袋！',
      scoreLabel: (n) => `已投進 ${n} 袋`,
      ranks: {
        idle: '點按鈕或點擊畫面試試手感',
        first: '漂亮進球！順利趕上今天這班車',
        good: '巷口神射手，鄰居都在幫你拍手',
        great: '夜市套圈圈等級的拋物線！',
        master: '傳說級追車大師，今晚直接滿分破關',
      },
      hitFeedback: ['進球！', '準喔！', '漂亮！', '趕上了！'],
      ariaAnnouncement: (count, feedback) => `${feedback} 目前已投進 ${count} 袋。`,
    },
  },
  showcase: {
    eyebrow: '打開地圖你會看到',
    title: '倒數到站，一眼看懂',
    subtitle: '每個停靠點都有自己的倒數，整條路線的停靠順序也一目瞭然。',
    card: {
      title: '站點卡片',
      body: '還有幾分鐘抵達、今天收哪幾類；一鍵導航、收藏，或分享給鄰居。',
    },
    route: {
      title: '整條路線',
      body: '依停靠順序排好，已過站變灰。收運車的位置依官方時刻表推估，不是即時 GPS。',
    },
    demoNote: '示意畫面：站點資料保留原文，介面會跟著你的語言。',
  },
  story: {
    eyebrow: '靈感來源',
    quote: '「等垃圾車太被動了，我要自己去找垃圾車！」',
    nightBadge: '22:00 · 高雄',
    summary:
      '一位嫁來台灣的韓國人想親手把垃圾丟進垃圾車，住的大樓卻有垃圾集中室，完全遇不到車。於是晚上十點，她請老公發動機車出門追車。這張地圖，就是想讓每個想追車的人，打開就能找到下一班。',
    creditPrefix: '靈感來自 ',
    creditAuthorHandle: '@yun_san1208',
    creditMiddle: ' 的 Instagram 漫畫',
    creditComicTitle: '〈韓國人的台灣願望清單：投擲垃圾〉',
    creditSuffix: '，謝謝她把台灣日常畫得這麼可愛。',
    creditAriaPost: '在 Instagram 查看 @yun_san1208 的原作漫畫貼文',
    creditAriaAuthor: '前往 @yun_san1208 的 Instagram 主頁',
  },
  cities: {
    eyebrow: '收錄縣市',
    title: '目前支援台灣 11 個縣市',
    subtitle: '超過 9 萬個官方公開停靠時段，每週自動同步；也能直接瀏覽各行政區的時刻表。',
    scheduleCta: '查看時刻表',
    mapCta: '在地圖上探索全部站點',
  },
  tips: {
    eyebrow: '新手倒垃圾指南',
    title: '第一次倒垃圾？記住這 5 件事',
    items: [
      {
        title: '出門前先把三類分好',
        body: '一般垃圾、資源回收（紙類、寶特瓶、金屬等）和廚餘分開裝。廚餘倒進廚餘桶，塑膠袋別跟著丟。',
      },
      {
        title: '雙北要用專用垃圾袋',
        body: '台北市、新北市的一般垃圾要裝專用垃圾袋（超商、超市買得到），資源回收不用；基隆、桃園、新竹、台中、台南、高雄、宜蘭、彰化、雲林用一般袋即可。',
      },
      {
        title: '黃車收垃圾，白綠車收回收',
        body: '黃色垃圾車收一般垃圾，車尾通常掛著廚餘桶；資源回收車多半緊跟在後，或在指定日出動。',
      },
      {
        title: '留意停收日，常見是週三與週日',
        body: '台北、高雄週三、週日停收；新北、台中等地依站點而定。出門前先在地圖上確認今天有沒有收。',
      },
      {
        title: '提早 5 分鐘到路口',
        body: '路況與清運量會讓到站時間差個幾分鐘，提早站定位最保險。',
      },
    ],
  },
  bins: {
    eyebrow: '在外面找垃圾桶？',
    title: '台北街頭的垃圾桶在哪裡',
    body: '台北路邊垃圾桶不多，主要在公車站、捷運站出入口和人行道旁。地圖可以顯示台北市 600 多個行人專用清潔箱，以及捷運站、公園等 100 多處場域的清潔箱。清潔箱只收隨手產生的小垃圾，嚴禁丟家用垃圾（最高罰 6,000 元），家用垃圾請交給垃圾車。',
    mapCta: '在地圖上顯示清潔箱',
    listCta: '依行政區查看清單',
  },
  finalCta: {
    title: '今晚的垃圾車，準備好要追了嗎？',
    body: '不用下載 App，打開就能查。把常用站點加入收藏，加到手機主畫面後，沒網路也能看時刻表。',
    button: '開啟垃圾車地圖',
  },
  footer: {
    navLabel: '頁尾連結',
    openMap: '互動地圖',
    llms: 'AI 網站指南（llms.txt）',
    mcp: 'MCP 伺服器',
    github: 'GitHub 原始碼',
    privacy: '隱私權政策',
    disclaimer:
      '站點與時刻資料整理自各縣市政府與環境部公開資料；收運車位置依官方時刻表推估，並非即時 GPS。實際清運請以當地清潔隊公告為準。',
  },
};
