// 全台衛教資源網站：中央機關與民間團體、22 縣市衛生局。
// ⚠️ 網址請定期查證。verified 為 false 時畫面會標「待查證」，並一律附上搜尋連結當備援。

export const HEALTH_SOURCE = { checkedAt: '2026-12-15', verified: false };

/** 全國衛教網站，依主題分組 */
export const NATIONAL_HEALTH = [
  {
    group: '孕產與育兒衛教',
    links: [
      { label: '國民健康署', url: 'https://www.hpa.gov.tw/', desc: '兒童健康手冊、兒童預防保健、新生兒篩檢' },
      { label: '健康九九+ 衛教網', url: 'https://health99.hpa.gov.tw/', desc: '國健署衛教文章、影片與教材下載' },
      { label: '孕產婦關懷網站', url: 'https://mammy.hpa.gov.tw/', desc: '孕期到產後的照護知識，搭配 0800-870-870 專線' },
    ],
  },
  {
    group: '疫苗與傳染病',
    links: [
      { label: '疾病管制署', url: 'https://www.cdc.gov.tw/', desc: '兒童預防接種時程、傳染病衛教' },
    ],
  },
  {
    group: '早產兒',
    links: [
      { label: '早產兒基金會', url: 'https://www.pbf.org.tw/', desc: '早產兒照護衛教、追蹤與家長支持' },
    ],
  },
  {
    group: '醫療與福利',
    links: [
      { label: '衛生福利部', url: 'https://www.mohw.gov.tw/', desc: '政策公告與各項福利' },
      { label: '衛福部社會及家庭署', url: 'https://www.sfaa.gov.tw/', desc: '托育、育兒津貼與親子館' },
      { label: '中央健康保險署', url: 'https://www.nhi.gov.tw/', desc: '健保給付與就醫查詢' },
      { label: '台灣兒科醫學會', url: 'https://www.pediatr.org.tw/', desc: '兒科醫師撰寫的家長衛教' },
    ],
  },
];

/**
 * 各縣市衛生局官網，id 對應 policies.js 的 COUNTIES。
 * url 為 null 表示尚未確認，畫面只顯示搜尋連結。
 */
export const COUNTY_HEALTH = {
  taipei: { title: '臺北市政府衛生局', url: 'https://health.gov.taipei/' },
  newtaipei: { title: '新北市政府衛生局', url: 'https://www.health.ntpc.gov.tw/' },
  keelung: { title: '基隆市衛生局', url: 'https://www.klchb.gov.tw/' },
  taoyuan: { title: '桃園市政府衛生局', url: 'https://dph.tycg.gov.tw/' },
  hsinchucounty: { title: '新竹縣政府衛生局', url: 'https://www.hcshb.gov.tw/' },
  hsinchucity: { title: '新竹市衛生局', url: 'https://dph.hccg.gov.tw/' },
  miaoli: { title: '苗栗縣政府衛生局', url: 'https://www.mlshb.gov.tw/' },
  taichung: { title: '臺中市政府衛生局', url: 'https://www.health.taichung.gov.tw/' },
  changhua: { title: '彰化縣衛生局', url: 'https://www.chshb.gov.tw/' },
  nantou: { title: '南投縣政府衛生局', url: 'https://www.ntshb.gov.tw/' },
  yunlin: { title: '雲林縣衛生局', url: 'https://www.ylshb.gov.tw/' },
  chiayicounty: { title: '嘉義縣衛生局', url: 'https://www.cyshb.gov.tw/' },
  chiayicity: { title: '嘉義市政府衛生局', url: 'https://www.cichb.gov.tw/' },
  tainan: { title: '臺南市政府衛生局', url: 'https://health.tainan.gov.tw/' },
  kaohsiung: { title: '高雄市政府衛生局', url: 'https://khd.kcg.gov.tw/' },
  pingtung: { title: '屏東縣政府衛生局', url: 'https://www.ptshb.gov.tw/' },
  yilan: { title: '宜蘭縣政府衛生局', url: 'https://www.ilshb.gov.tw/' },
  hualien: { title: '花蓮縣衛生局', url: 'https://www.hlshb.gov.tw/' },
  taitung: { title: '臺東縣衛生局', url: 'https://www.ttshb.gov.tw/' },
  penghu: { title: '澎湖縣政府衛生局', url: 'https://www.phchb.gov.tw/' },
  kinmen: { title: '金門縣衛生局', url: 'https://phb.kinmen.gov.tw/' },
  lienchiang: { title: '連江縣衛生福利局', url: null },
};

/** 找保母（居家托育人員）：全國查詢入口與挑選時要確認的事 */
export const NANNY = {
  links: [
    { label: '居家托育人員（保母）查詢與媒合', url: 'https://ncwisweb.sfaa.gov.tw/', desc: '衛福部社家署，可查已登記的保母' },
    { label: '各縣市居家托育服務中心連絡表', url: 'https://www.sfaa.gov.tw/sfaa/list/detail/5h1/5vv', desc: '協助媒合、輔導與訪視保母' },
  ],
  // 縣市搜尋連結的主題，畫面會在前面加上縣市名稱
  searchTopics: ['居家托育服務中心', '準公共保母'],
  checklist: [
    '確認保母有縣市政府核發的居家托育服務登記證書',
    '想領托育補助，要選有和縣市政府簽約的「準公共」保母',
    '簽訂書面托育契約，寫清楚收托時間、費用與請假規定',
    '先到保母家看環境：安全的睡眠空間、門窗與插座防護',
  ],
};

/** 每個縣市都附的搜尋連結（找當地的育兒衛教、預防接種、親子館） */
export const LOCAL_SEARCH_TOPICS = ['育兒衛教', '兒童預防接種', '兒童發展聯合評估中心'];
