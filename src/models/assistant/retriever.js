// 查衛教資料：用相鄰兩個字切詞的 BM25，在瀏覽器裡就能跑，不用伺服器。
import { normalize } from './text.js';

const K1 = 1.2;
const B = 0.5;
const WEIGHT = { title: 3, asks: 2, text: 1 };
/** 兩個條件都沒達到就說不知道，不硬答：分數夠高，或問題裡的詞大多在文章裡找得到（很短的問題） */
const MIN_SCORE = 6;
const MIN_COVERAGE = 0.35;
/** 幾乎每篇都有的主題詞，用來分辨文章的作用不大，降低比重 */
const COMMON = new Set(['視網', '網膜', '膜病', '病變', 'rop', '矯正', '正年', '年齡']);
const COMMON_WEIGHT = 0.3;
/** 沒有提到這些字，就不是助理的主題 */
const TOPIC = /矯正|校正|修正年齡|實際年齡|早產|預產期|提早|生長曲線|rop|視網膜|眼|視力|近視|斜視|弱視|失明|瞎|看不見|散瞳|雷射|vegf|plus|加號|zone|篩檢|分期|第\d期|\d期|疫苗|預防針|預防接種|副食品|發展|里程碑|翻身|落後|遲緩|早療|早期療育|\d{2}週/;
const STOP = new Set(['寶寶', '早產', '產兒', '什麼', '怎麼', '可以', '請問', '我的', '我們', '是不', '不是', '嗎', '的寶', '時候', '麼時', '需要', '的時']);

/** 同義詞換成資料裡的寫法，問題和文章都會換 */
const SYNONYMS = [
  [/^(?:請問|想問)?什麼(?:是|叫做?)(?![^。?!]*\d期)([^。?!,]+)/, '$1是什麼'],
  [/醫生/g, '醫師'], [/打針/g, '注射'], [/預防針|預防注射|預防接種/g, '疫苗'], [/早療/g, '早期療育'],
  [/(簡單)?(解釋|介紹|說明)(一下)?/g, '是什麼'], [/小孩|孩子|女兒|兒子|孫子|孫女|小朋友/g, '寶寶'],
  [/成功的?機會|機率/g, '成功率'], [/麻醉/g, '麻藥'], [/不一樣|不同|差別/g, '差在哪'], [/容易(得|有)/g, '風險比較高'],
  [/看得見/g, '會不會看不見'], [/抬頭|坐起來|會爬|走路|微笑/g, '翻身'],
  [/看眼科|看眼底|檢查眼底|檢查眼睛|眼睛檢查|檢查視網膜|視網膜檢查|眼科檢查/g, '眼底檢查'], [/常(?=檢查|眼底|回診|追蹤)/g, '多久一次'],
];
const unify = (text) => SYNONYMS.reduce((s, [from, to]) => s.replace(from, to), normalize(text));

function tokens(text) {
  const out = [];
  for (const part of unify(text).match(/[\u4e00-\u9fff]+|[a-z0-9]+/g) ?? []) {
    if (/^[a-z0-9]/.test(part)) out.push(part);
    else for (let i = 0; i < part.length - 1; i += 1) out.push(part.slice(i, i + 2));
  }
  return out.filter((t) => !STOP.has(t));
}

export class Retriever {
  #docs;
  #df = new Map();
  #avg;

  /** @param {{ title, asks, text }[]} articles */
  constructor(articles) {
    this.#docs = articles.map((article) => {
      const tf = new Map();
      const add = (text, w) => tokens(text).forEach((t) => tf.set(t, (tf.get(t) ?? 0) + w));
      add(article.title, WEIGHT.title);
      article.asks.forEach((a) => add(a, WEIGHT.asks));
      article.text.forEach((p) => add(p, WEIGHT.text));
      for (const t of tf.keys()) this.#df.set(t, (this.#df.get(t) ?? 0) + 1);
      return { article, tf, length: [...tf.values()].reduce((a, b) => a + b, 0) };
    });
    this.#avg = this.#docs.reduce((s, d) => s + d.length, 0) / this.#docs.length;
  }

  static inTopic(q) {
    return TOPIC.test(q);
  }

  /** @returns {{ article, score, sure: boolean }[]} 分數由高到低；sure 為 false 的只能當「你是不是想問」，不能當答案 */
  search(question) {
    const query = new Set(tokens(question));
    const n = this.#docs.length;
    return this.#docs
      .map(({ article, tf, length }) => {
        let score = 0;
        let matched = 0;
        let total = 0;
        for (const t of query) {
          const f = tf.get(t) ?? 0;
          const df = this.#df.get(t) ?? 0;
          const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5)) * (COMMON.has(t) ? COMMON_WEIGHT : 1);
          total += idf;
          if (!f) continue;
          matched += idf;
          score += idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * length) / this.#avg)));
        }
        return { article, score, sure: score >= MIN_SCORE || (total > 0 && matched / total >= MIN_COVERAGE) };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }
}
