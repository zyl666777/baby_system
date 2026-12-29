// 早產兒衛教助理的資料：涵蓋「矯正年齡」和「早產兒視網膜病變（ROP）」。
// 助理只會原文引用這裡的 text，不會自己編內容；要改答案就改這裡。
// ⚠️ 內容依公開衛教資料改寫，正式公開前請由兒科、眼科醫師或護理師審閱。

/**
 * 目前開放回答的主題：'age'（矯正年齡的說明）、'rop'（視網膜病變與 3D 眼球）。
 * 空的代表只計算矯正年齡，下面的文章都不顯示。醫護人員審閱後，把主題加回來就會恢復，
 * 改完要執行 node scripts/export-assistant-guide.mjs 同步給後端。
 */
export const ACTIVE_TOPICS = [];

/** 資料來源，checkedAt 是打開原始頁面核對的日期 */
export const GUIDE_SOURCES = {
  hpaHome: { title: '早產兒居家照護錦囊', publisher: '國民健康署孕產兒關懷網站', url: 'https://mammy.hpa.gov.tw/Home/NewsKBContent?id=3622&type=01', checkedAt: '2026-12-28' },
  hpaHome2021: { title: '早產兒居家照護錦囊（2021 年版）', publisher: '國民健康署孕產兒關懷網站', url: 'https://mammy.hpa.gov.tw/Home/NewsKBContent?id=1937&type=01', checkedAt: '2026-12-28' },
  pbfQa: { title: '常見問題', publisher: '台灣早產兒基金會', url: 'https://www.pbf.org.tw/resources/qa', checkedAt: '2026-12-28' },
  pbfBook: { title: '早產兒居家照護手冊（父母篇，2010 年第 3 版）', publisher: '台灣早產兒基金會', url: 'https://wd.vghtpe.gov.tw/NMCC/files/2010-%E6%97%A9%E7%94%A2%E5%85%92%E5%B1%85%E5%AE%B6%E7%85%A7%E8%AD%B7-%E4%B8%AD%E6%96%87%E6%89%8B%E5%86%8A.pdf', checkedAt: '2026-12-28' },
  aapAge: { title: 'Corrected Age For Preemies', publisher: '美國兒科醫學會', url: 'https://www.healthychildren.org/English/ages-stages/baby/preemie/Pages/Corrected-Age-For-Preemies.aspx', checkedAt: '2026-12-28' },
  aapMilestones: { title: 'Preemie Milestones', publisher: '美國兒科醫學會', url: 'https://www.healthychildren.org/English/ages-stages/baby/preemie/Pages/Preemie-Milestones.aspx', checkedAt: '2026-12-28' },
  ntuhRop: { title: '認識早產兒視網膜病變', publisher: '臺大醫院健康電子報', url: 'https://epaper.ntuh.gov.tw/health/202211/PDF/%E8%AA%8D%E8%AD%98%E6%97%A9%E7%94%A2%E5%85%92%E8%A6%96%E7%B6%B2%E8%86%9C%E7%97%85%E8%AE%8A.pdf', checkedAt: '2026-12-28' },
  cgmhRop: { title: '早產兒視網膜病變（兒童醫療 37 卷 3 期）', publisher: '高雄長庚紀念醫院', url: 'https://www.cgmh.org.tw/cgmn/cgmn_file/1602047.pdf', checkedAt: '2026-12-28' },
  vghRop: { title: '早產兒視網膜檢查就診須知', publisher: '臺北榮民總醫院眼科', url: 'https://wd.vghtpe.gov.tw/ophopd/files/25_premature%20infant%20retina%20notice(113).pdf', checkedAt: '2026-12-28' },
  neiRop: { title: 'Retinopathy of Prematurity', publisher: '美國國家眼科研究所', url: 'https://nei.nih.gov/health/rop', checkedAt: '2026-12-28' },
  tmuhPreemie: { title: '早產兒（疾病介紹）', publisher: '臺北醫學大學附設醫院', url: 'https://www.tmuh.org.tw/UploadFile/files/063%E6%97%A9%E7%94%A2%E5%85%92.pdf', checkedAt: '2026-12-28' },
};

/**
 * 每筆欄位：
 * - title：畫面上的問題，也用在「你可能還想問」
 * - asks：家長可能的其他問法，只用來搜尋，不會顯示
 * - text：答案，一個元素一段
 * - sources：GUIDE_SOURCES 的鍵
 * - tool：附帶的工具（age＝幫我算、rop＝打開 3D 眼球、log＝寶寶紀錄）
 */
export const ALL_ARTICLES = [
  // ---------- 矯正年齡 ----------
  {
    id: 'age-what', title: '矯正年齡是什麼？',
    asks: ['矯正年齡的意思', '矯正年齡到底是什麼', '實際年齡和矯正年齡差在哪', '為什麼早產兒要用矯正年齡', '為什麼要另外算一個年齡', '校正年齡 修正年齡'],
    text: ['矯正年齡是從「預產期當天」開始算的年齡；實際年齡則是從出生那天開始算。', '早產兒提早出生，用矯正年齡來看，比較能知道他和同齡寶寶相比的發展情形。'],
    sources: ['pbfQa', 'aapAge'], tool: 'age',
  },
  {
    id: 'age-how', title: '矯正年齡怎麼算？',
    asks: ['矯正年齡的計算方法', '計算公式', '用預產期算年齡', '提早出生 年齡怎麼扣', '提早幾週要怎麼扣'],
    text: ['用「今天的日期」減去「預產期」。例如 5 月 1 日出生、預產期是 7 月 1 日，到了 8 月 1 日，矯正年齡就是 1 個月。', '不記得預產期時，可以用 40 週減去出生週數，算出早了幾週，再從實際年齡扣掉。'],
    sources: ['hpaHome', 'aapAge'], tool: 'age',
  },
  {
    id: 'age-use', title: '哪些事情要看矯正年齡？',
    asks: ['什麼時候用矯正年齡', '什麼情況看實際年齡', '生長曲線要用矯正年齡嗎', '體重身高頭圍 生長評估 用哪個年齡', '兒童健康手冊 生長曲線 早產'],
    text: ['看生長、神經發展，以及添加副食品的時間，用矯正年齡。', '打預防針則依實際出生年齡，不用矯正。'],
    sources: ['hpaHome', 'pbfQa'], tool: 'log',
  },
  {
    id: 'age-until', title: '矯正年齡要用到幾歲？',
    asks: ['矯正年齡用到什麼時候', '幾歲以後不用矯正', '兩歲以後還要矯正嗎', '滿兩歲就不用矯正', '三歲還要看矯正年齡嗎', '什麼時候可以停止矯正'],
    text: ['各資料的說法不完全一樣：台灣早產兒基金會手冊和美國兒科醫學會寫到約 2 歲，國民健康署的資料則寫 3 歲前都適用。', '滿 2 歲後要不要繼續用，請在回診時問醫師，依寶寶的發展情形決定。'],
    sources: ['pbfBook', 'aapMilestones', 'hpaHome2021'],
  },
  {
    id: 'age-vaccine', title: '早產兒打疫苗看哪個年齡？',
    asks: ['預防針要用矯正年齡嗎', '疫苗要延後嗎', '可以晚一點打疫苗嗎', '預防接種 時間 早產', '打預防針 實際年齡', '早產兒什麼時候打疫苗', '出生滿幾個月打疫苗'],
    text: ['預防注射依「實際出生年齡」計算，不用矯正年齡。', '有些疫苗另外有體重等條件，接種時間請和醫師確認。'],
    sources: ['hpaHome', 'pbfBook'],
  },
  {
    id: 'age-food', title: '早產兒什麼時候開始吃副食品？',
    asks: ['副食品要看矯正年齡還是實際年齡', '幾個月可以吃副食品', '添加副食品的時間', '什麼時候吃米糊 果泥 固體食物', '副食品準備好的表現'],
    text: ['副食品用矯正年齡來看，通常在矯正 4 到 6 個月開始，不要早於矯正 4 個月。', '也要看寶寶準備好了沒：頭能穩穩撐住、扶著可以坐、會伸手拿東西往嘴裡放。開始前可以先和醫師討論。'],
    sources: ['pbfBook', 'pbfQa'], tool: 'age',
  },
  {
    id: 'age-milestone', title: '早產兒的發展要怎麼看？',
    asks: ['發展里程碑', '翻身 坐 爬 走路 比別人慢', '早產兒幾個月會翻身', '什麼時候會翻身', '多大會坐', '發展比同齡慢正常嗎', '親戚說寶寶長得慢 長太慢', '發展要跟誰比'],
    text: ['2 歲以前，用矯正年齡對照發展里程碑。', '例如 32 週出生的寶寶，實際 4 個月大時，矯正年齡是 2 個月，這時應該看 2 個月大的發展，例如會抬頭、會微笑，而不是 4 個月大的翻身。'],
    sources: ['aapAge', 'aapMilestones'], tool: 'age',
  },
  {
    id: 'age-behind', title: '用矯正年齡看還是跟不上，怎麼辦？',
    asks: ['發展遲緩', '需要做早期療育嗎', '矯正後還是落後', '發展沒跟上要找誰', '追不上同齡'],
    text: ['請把你看到的情形帶到回診時和醫師討論，也可以詢問是否需要早期療育評估。', '多數早產兒在 2 歲左右會趕上一般的發展範圍；還沒趕上的孩子，可能需要更長時間的協助。'],
    sources: ['aapMilestones'],
  },
  // ---------- ROP ----------
  {
    id: 'rop-what', title: 'ROP（早產兒視網膜病變）是什麼？',
    asks: ['視網膜病變的意思', 'ROP是什麼', 'ROP是什麼病', 'ROP全名', '早產兒眼睛的病', '早產兒視網膜的問題'],
    text: ['ROP 是早產兒的眼睛疾病：視網膜上的血管還沒長完就出生，之後長得不正常。', '很多輕微的情況會自己好轉，有些則需要治療來保護視力。'],
    sources: ['neiRop', 'ntuhRop'], tool: 'rop',
  },
  {
    id: 'rop-cause', title: '為什麼會有 ROP？哪些寶寶風險比較高？',
    asks: ['ROP的原因', '危險因子', '氧氣會造成視網膜病變嗎', '吸氧氣太久會傷到眼睛嗎', '用氧氣 呼吸器 眼睛', '為什麼會得', '哪種早產兒風險比較高'],
    text: ['出生週數越小、體重越輕，風險越高。', '其他相關因素包括：長時間或高濃度使用氧氣、呼吸或心臟疾病、呼吸暫停、輸血、感染等。這些治療常常是救命必需的，有疑問請和醫療團隊討論。'],
    sources: ['cgmhRop', 'neiRop'],
  },
  {
    id: 'rop-who', title: '哪些早產兒需要做 ROP 篩檢？',
    asks: ['誰要檢查眼睛', '幾週出生要做眼底檢查', '1500公克 體重 篩檢條件', '週出生需要檢查眼睛嗎', '需要做眼底篩檢嗎', '每個早產兒都要檢查嗎', '也要做眼底檢查嗎', '體重多少以下要檢查'],
    text: ['各醫院的條件略有不同。臺大醫院的資料寫：出生 30 週又 6 天以下、體重 1500 公克以下，或醫師判斷病情不穩定（例如長期用氧氣）。高雄長庚的資料寫：未滿 32 週或未滿 1500 公克；體重較重但有危險因子的，也建議檢查。', '寶寶需不需要檢查，由新生兒科或眼科醫師決定。沒有人主動提起時，可以直接問醫師。'],
    sources: ['ntuhRop', 'cgmhRop'],
  },
  {
    id: 'rop-when', title: '第一次 ROP 檢查是什麼時候？',
    asks: ['什麼時候開始檢查眼底', '出生多久要檢查眼睛', '第一次眼底檢查時間', '眼底檢查最早什麼時候做', '幾週做第一次檢查'],
    text: ['臺大醫院的資料寫：出生滿 4 週，或從懷孕開始算滿 31 週，取比較晚的那一個。', '實際日期由醫師安排，這時寶寶可能還在住院。請以醫院給你的時間為準。'],
    sources: ['ntuhRop'],
  },
  {
    id: 'rop-follow', title: 'ROP 要追蹤多久？多久檢查一次？',
    asks: ['多久回診一次', '眼底檢查要做到什麼時候', '追蹤到什麼時候可以停', '檢查間隔', '為什麼要這麼常檢查', '幾週後再回來看', '可以不去回診嗎', '錯過檢查', '忘記回診'],
    text: ['每次檢查後，由眼科醫師決定下次時間。美國國家眼科研究所的資料寫，常見是每 1 到 3 週一次。', '通常會追蹤到視網膜血管長完為止。ROP 可能變化得很快，請不要錯過任何一次檢查；沒辦法去時，儘快打電話改時間。'],
    sources: ['neiRop', 'vghRop'],
  },
  {
    id: 'rop-prep', title: 'ROP 檢查前要準備什麼？',
    asks: ['檢查前可以喝奶嗎', '檢查前要禁食嗎', '眼底檢查要帶什麼', '檢查當天注意事項', '檢查要多久時間'],
    text: ['臺北榮總的就診須知寫：檢查前 1 小時不要餵奶，避免哭鬧時溢奶嗆到；檢查完就可以餵。', '請準備寶寶的出生日期、預產期和出生體重，也可以帶安撫奶嘴。全程約 2 小時，因為點散瞳藥水後要等 30 分鐘到 1 小時。每家醫院規定不同，請以就診醫院的說明為準。'],
    sources: ['vghRop'],
  },
  {
    id: 'rop-exam', title: 'ROP 檢查怎麼做？會痛嗎？',
    asks: ['眼底檢查過程', '檢查會不會痛', '寶寶檢查一直哭', '撐開眼睛 開眼器', '檢查會用麻藥嗎', '點散瞳之後會怎麼樣', '散瞳劑'],
    text: ['先點散瞳眼藥水，等瞳孔放大後，用毛毯包住寶寶的手腳，再用撐開眼皮的器具看眼底。', '高雄長庚的資料說明，檢查會用表面麻藥，眼球不痛，但撐開眼皮會不舒服；儀器的光比較強，寶寶可能會哭一下。'],
    sources: ['vghRop', 'cgmhRop'],
  },
  {
    id: 'rop-signs', title: '在家看得出 ROP 嗎？',
    asks: ['ROP有什麼症狀', '初期有症狀嗎', '眼睛看起來正常還要檢查嗎', '怎麼發現視網膜病變', '早期症狀', '在家怎麼觀察眼睛'],
    text: ['早期從外觀看不出來，要靠眼科醫師散瞳檢查眼底。所以就算眼睛看起來正常，也要照時間檢查。', '平時可以留意寶寶的目光會不會跟著東西移動。如果看到眼球一直晃動、不跟著看，或瞳孔看起來白白的，請儘快聯絡眼科醫師。'],
    sources: ['neiRop', 'vghRop'],
  },
  {
    id: 'rop-stages', title: 'ROP 分成哪幾期？',
    asks: ['第1期 第2期 第3期 第4期 第5期', 'ROP分期', '什麼是ROP第3期', '一共有幾期', '一期二期三期差別', '分界線 嵴 新生血管 視網膜剝離', '醫師說寶寶是第幾期'],
    text: ['第 1 期：有血管和沒血管的交界出現一條分界線。第 2 期：分界線變厚、隆起，叫做嵴。第 3 期：長出異常的新生血管。第 4 期：部分視網膜剝離。第 5 期：視網膜完全剝離。', '第 1、2 期通常定期追蹤。要不要治療，還要看病變的位置和有沒有 Plus 病變，由眼科醫師判斷。'],
    sources: ['cgmhRop', 'neiRop'], tool: 'rop',
  },
  {
    id: 'rop-plus', title: 'Plus 病變是什麼？',
    asks: ['plus disease', 'plus sign', '血管變粗變彎曲', '加號病變代表什麼', 'zone 區域 是什麼', '報告上寫 zone 1 zone 2 zone 3'],
    text: ['Plus 病變是指靠近視神經的血管出現異常，各期都可能發生。', '醫師評估 ROP 時會看三件事：血管長到哪一區（zone 1 到 3）、第幾期（1 到 5 期），以及有沒有 Plus 病變。'],
    sources: ['cgmhRop', 'ntuhRop'], tool: 'rop',
  },
  {
    id: 'rop-treat', title: 'ROP 怎麼治療？',
    asks: ['視網膜雷射', '眼內注射 抗血管新生因子 VEGF', '治療方式', '打針和雷射是在治療什麼', '要開刀嗎', '手術', '治療成功率'],
    text: ['常見方式是視網膜雷射，或在眼內注射抗血管新生因子藥物；視網膜剝離時可能需要手術。', '臺大醫院的資料寫，約 6.5% 到 17.5% 的病例需要治療，雷射的成功率約九成。適合哪一種，請和眼科醫師討論。'],
    sources: ['ntuhRop', 'neiRop'],
  },
  {
    id: 'rop-heal', title: 'ROP 會自己好嗎？會失明嗎？',
    asks: ['視網膜病變會好嗎', '會不會看不見', '會瞎掉嗎', '自行消退', '會影響視力嗎', '嚴重嗎'],
    text: ['多數病變會自己改善，但少數會惡化到視網膜剝離，可能造成視力受損甚至失明。', '最重要的是照時間檢查，及早發現、及早治療，保住視力的機會最大。'],
    sources: ['ntuhRop', 'neiRop'],
  },
  {
    id: 'rop-later', title: 'ROP 好了之後還要檢查眼睛嗎？',
    asks: ['長大後眼睛問題', '近視 斜視 弱視 散光 青光眼', '治療後還要追蹤嗎', '血管長好了還要看眼科嗎', '幾歲再檢查視力'],
    text: ['要。得過 ROP 的孩子，之後近視、弱視、斜視和視網膜剝離的機會比較高。', '臺北榮總的就診須知建議，就算視網膜血管已經長好，1 歲和上小學前仍要再檢查。'],
    sources: ['neiRop', 'vghRop'],
  },
];

export const topicOf = (articleId) => articleId.split('-')[0];

/** 助理現在能回答的文章 */
export const GUIDE = ALL_ARTICLES.filter((a) => ACTIVE_TOPICS.includes(topicOf(a.id)));

/** 一打開頁面時的建議問題 */
export const STARTERS = [
  '幫我算矯正年齡',
  ...(ACTIVE_TOPICS.includes('age') ? ['矯正年齡要用到幾歲？'] : []),
  ...(ACTIVE_TOPICS.includes('rop') ? ['哪些早產兒需要做 ROP 篩檢？', '打開 ROP 第 2 期的 3D 眼球'] : []),
];
