// 育兒政策資料
// ⚠️ 政策每年變動。每一筆都要有「來源」與「查證日期」，畫面會顯示出來；超過一年未查證會提醒使用者。

/** 中央政策：0-6 歲國家一起養 2.0（行政院頁面 2026-03-31 更新，2026-11-09 查證） */
export const CENTRAL = {
  source: {
    title: '行政院｜0-6歲國家一起養2.0',
    url: 'https://www.ey.gov.tw/Page/5A8A0CB5B41DA11E/1edab400-96b1-479d-919d-8ee14340fd26',
    checkedAt: '2026-11-09',
  },
  birthSubsidy: 100000, // 每胎合計（社會保險生育給付加計生育補助），115 年起
  // 0 至未滿 6 歲育兒津貼，每月；依胎次
  childAllowance: { 1: 5000, 2: 6000, 3: 7000 },
  // 0-2 歲托育補助，每月；送托公共化或準公共時領取，與育兒津貼擇一
  childcare: {
    public: { label: '公共化（公設民營托嬰中心、社區公共托育家園）', base: 7000 },
    quasi: { label: '準公共（準公共托嬰中心、準公共保母）', base: 13000 },
    parityBonus: { 1: 0, 2: 1000, 3: 2000 },
    incomeBonus: { normal: 0, midLow: 2000, low: 4000 },
  },
  items: [
    { name: '生育補助', target: '每一胎，115 年起', amount: '社會保險生育給付加計補助，合計 10 萬元' },
    { name: '育兒津貼', target: '0 至未滿 6 歲', amount: '每月第 1 胎 5,000 元、第 2 胎 6,000 元、第 3 胎以上 7,000 元' },
    { name: '托育補助（公共化）', target: '0–2 歲，送托公設民營托嬰中心或社區公共托育家園', amount: '每月 7,000 元' },
    { name: '托育補助（準公共）', target: '0–2 歲，送托準公共托嬰中心或準公共保母', amount: '每月 13,000 元' },
    { name: '托育補助加碼', target: '上述兩類', amount: '第 2 名子女加 1,000 元、第 3 名以上加 2,000 元；中低收入戶加 2,000 元、低收入戶加 4,000 元' },
    { name: '2–6 歲就學', target: '公立、非營利、準公共幼兒園', amount: '第 1 胎每月繳 1,000、2,000 或 3,000 元；中低及低收入戶免費' },
  ],
};

/**
 * 各縣市地方生育獎勵（另外加發，與中央 10 萬分開）。
 * ⚠️ 來源為民間整理，尚未逐一對照縣市政府公告：verified 為 false 時畫面會標示「待查證」。
 * third：第 3 胎以上；null 表示資料不明確。
 */
export const COUNTY_BONUS_SOURCE = {
  title: '亞尼活力｜2026 全台 22 縣市生育補助整理（2026-08-31）',
  url: 'https://www.yannigo.com/zt/yannigo/blog-detail/pregnancy/maternity-benefits/maternity-allowance/',
  checkedAt: '2026-11-09',
  verified: false,
};

export const COUNTIES = [
  // lat / lng 為縣市政府所在地附近的概略位置，只用來移動地圖視角
  { id: 'taipei', name: '臺北市', lat: 25.04, lng: 121.56, bonus: { first: 40000, second: 45000, third: 50000 } },
  { id: 'newtaipei', name: '新北市', lat: 25.01, lng: 121.46, bonus: { first: 40000, second: 45000, third: 50000 } },
  { id: 'keelung', name: '基隆市', lat: 25.13, lng: 121.74, bonus: { first: 30000, second: 30000, third: 30000 } },
  { id: 'taoyuan', name: '桃園市', lat: 24.99, lng: 121.30, bonus: { first: 30000, second: 40000, third: 50000 } },
  { id: 'hsinchucounty', name: '新竹縣', lat: 24.83, lng: 121.01, bonus: { first: 10000, second: 20000, third: 50000 }, note: '各鄉鎮另有加碼' },
  { id: 'hsinchucity', name: '新竹市', lat: 24.80, lng: 120.97, bonus: { first: 30000, second: 30000, third: 30000 } },
  { id: 'miaoli', name: '苗栗縣', lat: 24.56, lng: 120.82, bonus: { first: 20000, second: 20000, third: 20000 } },
  { id: 'taichung', name: '臺中市', lat: 24.16, lng: 120.65, bonus: { first: 20000, second: 20000, third: 30000 } },
  { id: 'changhua', name: '彰化縣', lat: 24.08, lng: 120.54, bonus: { first: 30000, second: 30000, third: 30000 }, note: '各鄉鎮市公所另有加碼' },
  { id: 'nantou', name: '南投縣', lat: 23.91, lng: 120.68, bonus: { first: 10000, second: 15000, third: 20000 } },
  { id: 'yunlin', name: '雲林縣', lat: 23.71, lng: 120.43, bonus: { first: 30000, second: 30000, third: null }, note: '整理資料寫「第 4 胎 10 萬」，第 3 胎請洽縣府' },
  { id: 'chiayicounty', name: '嘉義縣', lat: 23.46, lng: 120.25, bonus: { first: 12000, second: 24000, third: 36000 } },
  { id: 'chiayicity', name: '嘉義市', lat: 23.48, lng: 120.45, bonus: { first: 30000, second: 30000, third: 30000 } },
  { id: 'tainan', name: '臺南市', lat: 23.00, lng: 120.21, bonus: { first: 20000, second: 20000, third: 30000 }, note: '第 3、4 胎 3 萬' },
  { id: 'kaohsiung', name: '高雄市', lat: 22.63, lng: 120.30, bonus: { first: 30000, second: 30000, third: 30000 } },
  { id: 'pingtung', name: '屏東縣', lat: 22.67, lng: 120.49, bonus: { first: 20000, second: 30000, third: 30000 }, note: '各鄉鎮另有加碼' },
  { id: 'yilan', name: '宜蘭縣', lat: 24.75, lng: 121.75, bonus: { first: 18000, second: 18000, third: 18000 }, note: '各鄉鎮另有加碼' },
  { id: 'hualien', name: '花蓮縣', lat: 23.99, lng: 121.60, bonus: { first: 20000, second: 20000, third: 20000 } },
  { id: 'taitung', name: '臺東縣', lat: 22.76, lng: 121.14, bonus: { first: 40000, second: 45000, third: 50000 } },
  { id: 'penghu', name: '澎湖縣', lat: 23.57, lng: 119.58, bonus: { first: 30000, second: 50000, third: 70000 } },
  { id: 'kinmen', name: '金門縣', lat: 24.43, lng: 118.32, bonus: { first: 20000, second: 20000, third: 20000 }, note: '雙胞胎 6 萬、三胞胎 12 萬' },
  { id: 'lienchiang', name: '連江縣', lat: 26.16, lng: 119.95, bonus: { first: 20000, second: 50000, third: 80000 } },
];

/** 全國通用的托育查詢入口（衛福部社家署） */
export const CHILDCARE_LINKS = [
  { label: '立案托嬰中心查詢', url: 'https://ncwisweb.sfaa.gov.tw/home/index' },
  { label: '居家托育人員（保母）查詢與媒合', url: 'https://ncwisweb.sfaa.gov.tw/' },
  { label: '各縣市居家托育服務中心連絡表', url: 'https://www.sfaa.gov.tw/sfaa/list/detail/5h1/5vv' },
  { label: '親子館（托育資源中心）名冊', url: 'https://www.sfaa.gov.tw/sfaa/list/detail/5eC/5Ea' },
];
