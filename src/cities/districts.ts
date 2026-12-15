import type { City } from './cityRegistry';

// Every district each city publishes, with a stable ASCII slug for its static schedule URL
// (scripts/prerender.ts; a missing mapping fails the build). Search also uses the names to
// recognise districts and the cities they belong to (src/search/query.ts).
export const districtSlugs: Record<City, Record<string, string>> = {
  taipei: {
    中山區: 'zhongshan', 中正區: 'zhongzheng', 信義區: 'xinyi', 內湖區: 'neihu',
    北投區: 'beitou', 南港區: 'nangang', 士林區: 'shilin', 大同區: 'datong',
    大安區: 'da-an', 文山區: 'wenshan', 松山區: 'songshan', 萬華區: 'wanhua',
  },
  'new-taipei': {
    三峽區: 'sanxia', 三芝區: 'sanzhi', 三重區: 'sanchong', 中和區: 'zhonghe',
    五股區: 'wugu', 八里區: 'bali', 土城區: 'tucheng', 坪林區: 'pinglin',
    平溪區: 'pingxi', 新店區: 'xindian', 新莊區: 'xinzhuang', 板橋區: 'banqiao',
    林口區: 'linkou', 樹林區: 'shulin', 永和區: 'yonghe', 汐止區: 'xizhi',
    泰山區: 'taishan', 淡水區: 'tamsui', 深坑區: 'shenkeng', 烏來區: 'wulai',
    瑞芳區: 'ruifang', 石碇區: 'shiding', 石門區: 'shimen', 萬里區: 'wanli',
    蘆洲區: 'luzhou', 貢寮區: 'gongliao', 金山區: 'jinshan', 雙溪區: 'shuangxi',
    鶯歌區: 'yingge',
  },
  keelung: {
    七堵區: 'qidu', 中山區: 'zhongshan', 中正區: 'zhongzheng', 仁愛區: 'ren-ai',
    信義區: 'xinyi', 安樂區: 'anle', 暖暖區: 'nuannuan',
  },
  taoyuan: {
    中壢區: 'zhongli', 八德區: 'bade', 大園區: 'dayuan', 大溪區: 'daxi',
    復興區: 'fuxing', 平鎮區: 'pingzhen', 新屋區: 'xinwu', 桃園區: 'taoyuan',
    楊梅區: 'yangmei', 蘆竹區: 'luzhu', 觀音區: 'guanyin', 龍潭區: 'longtan',
    龜山區: 'guishan',
  },
  hsinchu: {
    北區: 'north', 東區: 'east', 香山區: 'xiangshan',
  },
  taichung: {
    中區: 'central', 北區: 'north', 北屯區: 'beitun', 南區: 'south', 南屯區: 'nantun',
    后里區: 'houli', 和平區: 'heping', 外埔區: 'waipu', 大安區: 'da-an', 大甲區: 'dajia',
    大肚區: 'dadu', 大里區: 'dali', 大雅區: 'daya', 太平區: 'taiping', 新社區: 'xinshe',
    東勢區: 'dongshi', 東區: 'east', 梧棲區: 'wuqi', 沙鹿區: 'shalu', 清水區: 'qingshui',
    潭子區: 'tanzi', 烏日區: 'wuri', 石岡區: 'shigang', 神岡區: 'shengang', 西區: 'west',
    西屯區: 'xitun', 豐原區: 'fengyuan', 霧峰區: 'wufeng', 龍井區: 'longjing',
  },
  tainan: {
    七股區: 'qigu', 下營區: 'xiaying', 中西區: 'west-central', 仁德區: 'rende',
    佳里區: 'jiali', 六甲區: 'liujia', 北區: 'north', 北門區: 'beimen',
    南化區: 'nanhua', 南區: 'south', 善化區: 'shanhua', 大內區: 'danei',
    學甲區: 'xuejia', 安南區: 'annan', 安定區: 'anding', 安平區: 'anping',
    官田區: 'guantian', 將軍區: 'jiangjun', 山上區: 'shanshang', 左鎮區: 'zuozhen',
    後壁區: 'houbi', 新化區: 'xinhua', 新市區: 'xinshi', 新營區: 'xinying',
    東區: 'east', 東山區: 'dongshan', 柳營區: 'liuying', 楠西區: 'nanxi',
    歸仁區: 'guiren', 永康區: 'yongkang', 玉井區: 'yujing', 白河區: 'baihe',
    西港區: 'xigang', 關廟區: 'guanmiao', 鹽水區: 'yanshui', 麻豆區: 'madou',
    龍崎區: 'longqi',
  },
  kaohsiung: {
    三民區: 'sanmin', 仁武區: 'renwu', 內門區: 'neimen', 六龜區: 'liugui',
    前金區: 'qianjin', 前鎮區: 'qianzhen', 大寮區: 'daliao', 大樹區: 'dashu',
    大社區: 'dashe', 小港區: 'xiaogang', 岡山區: 'gangshan', 左營區: 'zuoying',
    彌陀區: 'mituo', 新興區: 'xinxing', 旗山區: 'qishan', 旗津區: 'qijin',
    杉林區: 'shanlin', 林園區: 'linyuan', 梓官區: 'ziguan', 楠梓區: 'nanzi',
    橋頭區: 'qiaotou', 永安區: 'yong-an', 湖內區: 'hunei', 燕巢區: 'yanchao',
    田寮區: 'tianliao', 甲仙區: 'jiaxian', 美濃區: 'meinong', 苓雅區: 'lingya',
    茄萣區: 'qieding', 路竹區: 'luzhu', 阿蓮區: 'alian', 鳥松區: 'niaosong',
    鳳山區: 'fengshan', 鹽埕區: 'yancheng', 鼓山區: 'gushan',
  },
  yilan: {
    三星鄉: 'sanxing', 五結鄉: 'wujie', 冬山鄉: 'dongshan', 南澳鄉: 'nan-ao',
    員山鄉: 'yuanshan', 壯圍鄉: 'zhuangwei', 大同鄉: 'datong', 宜蘭市: 'yilan',
    礁溪鄉: 'jiaoxi', 羅東鎮: 'luodong', 蘇澳鎮: 'su-ao', 頭城鎮: 'toucheng',
  },
  changhua: {
    二林鎮: 'erlin', 二水鄉: 'ershui', 伸港鄉: 'shengang', 北斗鎮: 'beidou',
    和美鎮: 'hemei', 員林市: 'yuanlin', 埔心鄉: 'puxin', 埔鹽鄉: 'puyan',
    埤頭鄉: 'pitou', 大城鄉: 'dacheng', 大村鄉: 'dacun', 彰化市: 'changhua',
    永靖鄉: 'yongjing', 溪州鄉: 'xizhou', 溪湖鎮: 'xihu', 田中鎮: 'tianzhong',
    田尾鄉: 'tianwei', 社頭鄉: 'shetou', 福興鄉: 'fuxing', 秀水鄉: 'xiushui',
    竹塘鄉: 'zhutang', 線西鄉: 'xianxi', 芬園鄉: 'fenyuan', 花壇鄉: 'huatan',
    芳苑鄉: 'fangyuan', 鹿港鎮: 'lukang',
  },
  yunlin: {
    二崙鄉: 'erlun', 元長鄉: 'yuanchang', 北港鎮: 'beigang', 口湖鄉: 'kouhu',
    古坑鄉: 'gukeng', 台西鄉: 'taixi', 四湖鄉: 'sihu', 土庫鎮: 'tuku',
    大埤鄉: 'dapi', 崙背鄉: 'lunbei', 斗六市: 'douliu', 斗南鎮: 'dounan',
    東勢鄉: 'dongshi', 林內鄉: 'linnei', 水林鄉: 'shuilin', 莿桐鄉: 'citong',
    虎尾鎮: 'huwei', 褒忠鄉: 'baozhong', 西螺鎮: 'xiluo', 麥寮鄉: 'mailiao',
  },
  'hsinchu-county': {
    五峰鄉: 'wufeng', 北埔鄉: 'beipu', 寶山鄉: 'baoshan', 尖石鄉: 'jianshi',
    峨眉鄉: 'emei', 新埔鎮: 'xinpu', 新豐鄉: 'xinfeng', 橫山鄉: 'hengshan',
    湖口鄉: 'hukou', 竹北市: 'zhubei', 竹東鎮: 'zhudong', 芎林鄉: 'qionglin',
    關西鎮: 'guanxi',
  },
  miaoli: {
    三灣鄉: 'sanwan', 三義鄉: 'sanyi', 公館鄉: 'gongguan', 卓蘭鎮: 'zhuolan',
    南庄鄉: 'nanzhuang', 大湖鄉: 'dahu', 後龍鎮: 'houlong', 泰安鄉: 'tai-an',
    獅潭鄉: 'shitan', 竹南鎮: 'zhunan', 苑裡鎮: 'yuanli', 苗栗市: 'miaoli',
    西湖鄉: 'xihu', 通霄鎮: 'tongxiao', 造橋鄉: 'zaoqiao', 銅鑼鄉: 'tongluo',
    頭份市: 'toufen', 頭屋鄉: 'touwu',
  },
  nantou: {
    中寮鄉: 'zhongliao', 仁愛鄉: 'ren-ai', 信義鄉: 'xinyi', 南投市: 'nantou',
    名間鄉: 'mingjian', 國姓鄉: 'guoxing', 埔里鎮: 'puli', 水里鄉: 'shuili',
    竹山鎮: 'zhushan', 草屯鎮: 'caotun', 集集鎮: 'jiji', 魚池鄉: 'yuchi',
    鹿谷鄉: 'lugu',
  },
  'chiayi-city': {
    // HWMS files every route under 嘉義市環保局 (scripts/data/hwms.ts hwmsDistrict)
    嘉義市: 'chiayi',
  },
  'chiayi-county': {
    中埔鄉: 'zhongpu', 六腳鄉: 'liujiao', 大埔鄉: 'dapu', 大林鎮: 'dalin',
    太保市: 'taibao', 布袋鎮: 'budai', 新港鄉: 'xingang', 朴子市: 'puzi',
    東石鄉: 'dongshi', 梅山鄉: 'meishan', 民雄鄉: 'minxiong', 水上鄉: 'shuishang',
    溪口鄉: 'xikou', 番路鄉: 'fanlu', 竹崎鄉: 'zhuqi', 義竹鄉: 'yizhu',
    阿里山鄉: 'alishan', 鹿草鄉: 'lucao',
  },
  pingtung: {
    三地門鄉: 'sandimen', 九如鄉: 'jiuru', 佳冬鄉: 'jiadong', 來義鄉: 'laiyi',
    內埔鄉: 'neipu', 南州鄉: 'nanzhou', 屏東市: 'pingtung', 崁頂鄉: 'kanding',
    恆春鎮: 'hengchun', 新園鄉: 'xinyuan', 新埤鄉: 'xinpi', 春日鄉: 'chunri',
    東港鎮: 'donggang', 枋寮鄉: 'fangliao', 枋山鄉: 'fangshan', 林邊鄉: 'linbian',
    泰武鄉: 'taiwu', 滿州鄉: 'manzhou', 潮州鎮: 'chaozhou', 牡丹鄉: 'mudan',
    獅子鄉: 'shizi', 琉球鄉: 'liuqiu', 瑪家鄉: 'majia', 竹田鄉: 'zhutian',
    萬丹鄉: 'wandan', 萬巒鄉: 'wanluan', 車城鄉: 'checheng', 里港鄉: 'ligang',
    長治鄉: 'changzhi', 霧臺鄉: 'wutai', 高樹鄉: 'gaoshu', 鹽埔鄉: 'yanpu',
    麟洛鄉: 'linluo',
  },
  hualien: {
    光復鄉: 'guangfu', 卓溪鄉: 'zhuoxi', 吉安鄉: 'ji-an', 壽豐鄉: 'shoufeng',
    富里鄉: 'fuli', 新城鄉: 'xincheng', 玉里鎮: 'yuli', 瑞穗鄉: 'ruisui',
    秀林鄉: 'xiulin', 花蓮市: 'hualien', 萬榮鄉: 'wanrong', 豐濱鄉: 'fengbin',
    鳳林鎮: 'fenglin',
  },
  taitung: {
    卑南鄉: 'beinan', 台東市: 'taitung', 大武鄉: 'dawu', 太麻里鄉: 'taimali',
    延平鄉: 'yanping', 成功鎮: 'chenggong', 東河鄉: 'donghe', 池上鄉: 'chishang',
    海端鄉: 'haiduan', 綠島鄉: 'lyudao', 蘭嶼鄉: 'lanyu', 達仁鄉: 'daren',
    金峰鄉: 'jinfeng', 長濱鄉: 'changbin', 關山鎮: 'guanshan', 鹿野鄉: 'luye',
  },
  penghu: {
    七美鄉: 'qimei', 望安鄉: 'wang-an', 湖西鄉: 'huxi', 白沙鄉: 'baisha',
    西嶼鄉: 'xiyu', 馬公市: 'magong',
  },
  kinmen: {
    烈嶼鄉: 'lieyu', 烏坵鄉: 'wuqiu', 金城鎮: 'jincheng', 金寧鄉: 'jinning',
    金沙鎮: 'jinsha', 金湖鎮: 'jinhu',
  },
  lienchiang: {
    北竿鄉: 'beigan', 南竿鄉: 'nangan', 東引鄉: 'dongyin', 莒光鄉: 'juguang',
  },
};
