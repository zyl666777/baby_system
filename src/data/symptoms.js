// 症狀衛教資料：之後接 Spring Boot 時，這份資料會改成從 API 取得。
// ⚠️ 以下為示範內容，正式公開前請由兒科醫師或護理師審閱。
//
// 設計：網站只做衛教（這是什麼、在哪個部位、可能看到什麼、平常怎麼照護），
// 不替家長判斷「出現什麼就要就醫」；就醫一律寫「依情況就醫」，並請家長依醫囑與護理師出院衛教照護。

/** 每個症狀說明的最後都顯示這段（集中在這裡，要改字只改一處） */
export const CARE_NOTE = {
  title: '依情況就醫',
  text: '請依照醫囑與護理師的出院衛教照護寶寶；對寶寶的狀況有疑問時，請諮詢醫師或護理師。',
};

// 分類：一般寶寶常見症狀、早產兒常見問題
export const categories = {
  general: { label: '一般症狀' },
  preemie: { label: '早產兒常見問題' },
};

// id 必須和 babyMesh.js 裡每個 mesh 的 partId 一致（換成 .glb 模型時，就是模型裡物件的名稱）
export const parts = {
  head: { name: '頭部與臉' },
  chest: { name: '胸部' },
  belly: { name: '肚子' },
  diaper: { name: '尿布區' },
  arms: { name: '手臂' },
  legs: { name: '腿' },
};

/**
 * 每筆欄位：
 * - summary：這是什麼
 * - signs：可能看到的徵兆
 * - care：居家照護圖卡，art 是 public/care 裡的圖檔名稱，text 是說明文字
 */
export const symptoms = [
  {
    id: 'breathing',
    name: '呼吸困難',
    category: 'general',
    parts: ['chest', 'head'],
    summary: '寶寶呼吸費力或太快，可能是下呼吸道感染等狀況。',
    signs: ['呼吸明顯變快', '鼻翼搧動', '吸氣時肋骨間或胸骨下方凹陷', '呼吸時發出呻吟聲', '嘴唇或臉色發紫'],
    care: [
      { art: 'count-breath', text: '安靜時數一分鐘的呼吸次數，記下來給醫師參考' },
      { art: 'nose-clean', text: '鼻塞時可用生理食鹽水和吸鼻器清潔' },
      { art: 'feed-rest', text: '少量多餐餵奶，喝奶時讓寶寶休息' },
    ],
  },
  {
    id: 'seizure',
    name: '抽搐',
    category: 'general',
    parts: ['head', 'arms', 'legs'],
    summary: '全身或部分肢體不自主抽動，有時伴隨意識不清。',
    signs: ['四肢規律抽動或僵直', '眼睛上吊或凝視', '叫不醒、沒有反應', '嘴唇發紫'],
    care: [
      { art: 'side-safe', text: '讓寶寶側躺在安全的平面，移開周圍硬物' },
      { art: 'no-mouth', text: '不要往嘴裡塞任何東西、不要用力壓住手腳' },
      { art: 'record-video', text: '記下開始與結束時間，可以的話錄影給醫師看' },
    ],
  },
  {
    id: 'fever',
    name: '發燒',
    category: 'general',
    parts: ['head'],
    summary: '體溫 38°C 以上通常視為發燒，是身體對抗感染的反應。',
    signs: ['摸起來發燙', '活動力下降、比平常愛睡', '喝奶量減少', '持續哭鬧不易安撫'],
    care: [
      { art: 'temp', text: '用耳溫或肛溫測量並記錄時間與數值' },
      { art: 'clothes', text: '穿著透氣、不要包太緊' },
      { art: 'milk', text: '少量多次補充奶水' },
      { art: 'med', text: '退燒藥依醫師或藥師指示的劑量使用' },
    ],
  },
  {
    id: 'jaundice',
    name: '新生兒黃疸',
    category: 'general',
    parts: ['head', 'chest', 'belly', 'legs'],
    summary: '新生兒常見，皮膚和眼白偏黃，多數在出生後幾天出現並逐漸消退。',
    signs: ['黃色從臉部往身體、手腳蔓延', '眼白變黃', '大便顏色變淡或呈灰白色'],
    care: [
      { art: 'press-skin', text: '在自然光下按壓皮膚看黃的程度和範圍' },
      { art: 'stool-card', text: '每次換尿布對照兒童健康手冊的嬰兒大便辨識卡' },
      { art: 'feed-count', text: '餵食充足，觀察尿量和大便次數' },
    ],
  },
  {
    id: 'dehydration',
    name: '脫水',
    category: 'general',
    parts: ['head', 'diaper'],
    summary: '腹瀉、嘔吐或喝奶量減少時，寶寶容易流失水分。',
    signs: ['前囟門凹陷', '嘴唇和口腔乾燥', '哭的時候眼淚很少', '尿布濕的次數明顯變少'],
    care: [
      { art: 'milk-breast', text: '少量多次餵奶，母乳寶寶繼續親餵' },
      { art: 'wet-log', text: '記錄濕尿布次數（可用「寶寶紀錄」頁）' },
      { art: 'ors', text: '依醫師建議使用口服電解質液' },
    ],
  },
  {
    id: 'vomiting',
    name: '嘔吐',
    category: 'general',
    parts: ['belly'],
    summary: '喝奶後少量溢奶很常見；用力、大量或反覆的嘔吐則需要注意。',
    signs: ['噴射狀嘔吐', '每次餵完都吐', '吐出物帶綠色或血絲', '肚子鼓脹、摸起來硬'],
    care: [
      { art: 'burp-clock', text: '餵完直立抱 15–20 分鐘並拍嗝' },
      { art: 'small-feeds', text: '少量多餐，避免一次餵太多' },
      { art: 'side-after', text: '吐後讓寶寶側躺，避免嗆到' },
    ],
  },
  {
    id: 'cold',
    name: '鼻塞與咳嗽',
    category: 'general',
    parts: ['head', 'chest'],
    summary: '感冒常見症狀，多數在一到兩週內改善。',
    signs: ['流鼻水、鼻塞', '喝奶時因鼻塞中斷', '輕微咳嗽'],
    care: [
      { art: 'nose-then-feed', text: '餵奶前用生理食鹽水和吸鼻器清潔鼻子' },
      { art: 'air-humid', text: '室內保持通風與適當濕度' },
      { art: 'feed-rest', text: '少量多餐，讓寶寶喝奶時能休息' },
    ],
  },
  {
    id: 'colic',
    name: '腸絞痛',
    category: 'general',
    parts: ['belly'],
    summary: '健康的寶寶每天長時間哭鬧、難以安撫，常在傍晚發生，通常幾個月大後會改善。',
    signs: ['大哭時臉漲紅', '雙腿縮向肚子', '握拳、身體用力'],
    care: [
      { art: 'soothe', text: '抱著輕搖、包巾包裹、白噪音等方式安撫' },
      { art: 'feed-burp', text: '餵奶後拍嗝' },
      { art: 'take-break', text: '照顧者感到快崩潰時，先把寶寶放在安全的床上，離開休息幾分鐘，請家人接手' },
    ],
  },
  {
    id: 'diaper-rash',
    name: '尿布疹',
    category: 'general',
    parts: ['diaper'],
    summary: '尿布區皮膚因潮濕、摩擦而發紅，勤換尿布、保持乾燥通常會改善。',
    signs: ['屁股或鼠蹊部發紅', '皮膚粗糙或小紅點', '換尿布時哭鬧'],
    care: [
      { art: 'wash', text: '勤換尿布，大便後用清水洗淨、輕拍乾' },
      { art: 'air', text: '讓屁股透氣一段時間再包尿布' },
      { art: 'cream', text: '塗上一層護膚膏隔絕濕氣' },
    ],
  },
  {
    id: 'eczema',
    name: '濕疹',
    category: 'general',
    parts: ['head', 'arms', 'legs'],
    summary: '皮膚乾燥、發紅發癢，常出現在臉頰、手肘和膝蓋。',
    signs: ['皮膚乾燥脫屑', '紅色粗糙斑塊', '寶寶會磨蹭或抓癢'],
    care: [
      { art: 'bath-moist', text: '洗澡用溫水、時間短，洗後 3 分鐘內擦保濕' },
      { art: 'cotton', text: '穿棉質透氣衣物' },
      { art: 'nails', text: '修剪指甲，減少抓傷' },
    ],
  },
  // ---------- 早產兒常見問題 ----------
  {
    id: 'rds',
    name: '呼吸窘迫症候群',
    category: 'preemie',
    parts: ['chest'],
    summary: '肺部還沒發育成熟、缺少讓肺泡撐開的表面張力素，肺泡容易塌陷，出生後不久就呼吸困難，通常在新生兒加護病房治療。',
    signs: ['呼吸急促', '吸氣時胸部凹陷', '呼氣時發出呻吟聲', '膚色發紫'],
    care: [
      { art: 'kangaroo', text: '住院期間由醫療團隊治療，家長可參與袋鼠式護理' },
      { art: 'no-smoke-crowd', text: '出院後遠離二手菸、避免出入人多的場所' },
      { art: 'visit-vaccine', text: '依醫囑回診與施打疫苗' },
    ],
  },
  {
    id: 'apnea',
    name: '早產兒呼吸暫停',
    category: 'preemie',
    parts: ['chest', 'head'],
    summary: '控制呼吸的腦部還沒成熟，呼吸會短暫停止，常伴隨心跳變慢，出生週數越小越常見。',
    signs: ['呼吸停止約 20 秒以上', '膚色發白或發紫', '身體變軟、沒有反應'],
    care: [
      { art: 'cpr-class', text: '出院前請醫護人員教導嬰兒心肺復甦術' },
      { art: 'back-sleep', text: '讓寶寶仰睡，床上不放枕頭、棉被、玩偶' },
      { art: 'monitor-med', text: '依醫囑使用監測器或藥物' },
    ],
  },
  {
    id: 'nec',
    name: '壞死性腸炎',
    category: 'preemie',
    parts: ['belly'],
    summary: '腸道受損發炎，嚴重時腸壁會壞死，多發生在開始餵食之後的早產兒。',
    signs: ['肚子鼓脹、摸起來緊繃', '嘔吐，或吐出綠色液體', '大便帶血', '活動力和吸奶力變差'],
    care: [
      { art: 'feed-ordered', text: '依醫囑的奶量與速度餵食，不要自行加量' },
      { art: 'breastmilk', text: '有母乳時盡量提供' },
      { art: 'belly-stool', text: '每天留意肚子外觀與大便顏色' },
    ],
  },
  {
    id: 'bpd',
    name: '支氣管肺發育不良',
    category: 'preemie',
    parts: ['chest'],
    summary: '早產兒長時間需要氧氣或呼吸器後，肺部發育受到影響，出院後可能仍需氧氣，也比較容易因呼吸道感染而加重。',
    signs: ['呼吸比一般寶寶快', '容易喘', '感冒時症狀比較嚴重'],
    care: [
      { art: 'oxygen', text: '依醫囑使用氧氣與藥物' },
      { art: 'handwash', text: '照顧者勤洗手，家中禁菸' },
      { art: 'ask-doctor', text: '詢問醫師是否符合 RSV 預防性抗體的條件' },
    ],
  },
  {
    id: 'hypothermia',
    name: '體溫調節不佳',
    category: 'preemie',
    parts: ['head', 'chest', 'belly', 'arms', 'legs'],
    summary: '早產兒皮下脂肪少、體表面積相對大，比足月寶寶容易失溫。',
    signs: ['身體或手腳摸起來冰涼', '膚色發白或出現花斑', '活動力和吸奶力變差'],
    care: [
      { art: 'bath-wrap', text: '室溫保持舒適，洗澡時間短、洗完立刻擦乾包好' },
      { art: 'hat', text: '戴帽子減少頭部散熱' },
      { art: 'kangaroo', text: '可以袋鼠式護理（肌膚接觸）保暖' },
    ],
  },
  {
    id: 'rop',
    name: '早產兒視網膜病變',
    category: 'preemie',
    parts: ['head'],
    summary: '眼睛的視網膜血管還沒長完，可能長得不正常，嚴重時會影響視力。符合條件的早產兒需由眼科醫師定期篩檢。',
    signs: ['早期通常看不出異狀', '需靠眼科檢查才能發現'],
    care: [
      { art: 'eye-visit', text: '依醫師安排的時間回診做眼底檢查，不要錯過' },
      { art: 'eye-note', text: '記下每次檢查結果與下次回診日期' },
    ],
    link: { href: './rop.html', text: '看 3D 眼球模型：血管怎麼長、哪裡出問題 →' },
  },
  {
    id: 'ivh',
    name: '腦室內出血',
    category: 'preemie',
    parts: ['head'],
    summary: '早產兒腦部的血管很脆弱，可能在腦室周圍出血，多發生在出生後頭幾天，住院期間會用頭部超音波追蹤。',
    signs: ['輕度時常沒有明顯症狀', '嚴重時可能抽搐、活動力差', '前囟門鼓起'],
    care: [
      { art: 'head-us', text: '依醫師安排做頭部超音波與發展評估' },
      { art: 'head-measure', text: '定期量頭圍並記錄（可用「寶寶紀錄」頁）' },
    ],
  },
  {
    id: 'pda',
    name: '開放性動脈導管',
    category: 'preemie',
    parts: ['chest'],
    summary: '心臟附近一條出生後應該關閉的血管（動脈導管）沒有關閉，可能增加心臟和肺的負擔。',
    signs: ['醫師聽到心雜音', '呼吸比較喘', '吸奶容易累', '體重增加慢'],
    care: [
      { art: 'heart-visit', text: '依小兒心臟科安排追蹤' },
      { art: 'milk-weight', text: '記錄喝奶量與體重變化' },
    ],
  },
  {
    id: 'anemia',
    name: '早產兒貧血',
    category: 'preemie',
    parts: ['head', 'chest'],
    summary: '早產兒體內儲存的鐵質少、製造紅血球的速度慢，常會貧血，醫師可能會開鐵劑。',
    signs: ['膚色蒼白', '比較容易累', '吸奶時容易喘', '體重增加較慢'],
    care: [
      { art: 'iron-blood', text: '依醫囑補充鐵劑並回診抽血追蹤' },
      { art: 'black-stool', text: '鐵劑可能讓大便變黑，屬常見現象' },
    ],
  },
];
