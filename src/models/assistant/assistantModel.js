// Model：早產兒衛教助理。每句話的流程：檢查危險徵兆 → 決定用哪些工具 → 組出附出處的回答。不碰 DOM。
//
// 答案一律引用 data/preemieGuide.js 的原文，不會自己生成內容。用哪些工具有兩種決定方式：
// 有開啟 Claude 時由它判讀（#planFrom），沒開啟或失敗時用規則（#plan）。
// 危險徵兆先用規則檢查，在送出任何文字之前就攔下；Claude 只能再多攔，不能取消。
import { GUIDE, STARTERS, topicOf } from '../../data/preemieGuide.js';
import { correctedAge, parseIsoDay, today } from './correctedAge.js';
import { Retriever } from './retriever.js';
import { BOUNDARY_TEXT, dropNegated, findBoundary, findWarning, UNSURE_TEXT, WARNINGS } from './safety.js';
import { canCalculate, readSlots } from './slots.js';
import { normalize } from './text.js';

const WANT_AGE = /(幫我|想|請)?(算|計算|換算)[^。?!]{0,8}(矯正|校正|年齡)|(矯正|校正)年齡?[^。?!,]{0,6}(多少|幾個月|幾週|多大|幾天)/;
const NOT_AGE = /為什麼|怎麼算|如何算|怎麼計算|如何計算|公式|方法|用到|副食品|疫苗|預防針|開始|可以/;
const WANT_MODEL = /3d|模型|(打開|開啟|顯示|想看|看一下|看看)[^。?!]{0,8}(眼球|rop|視網膜|第?\d期)/;
const OTHER_TOPIC = /副食品|疫苗|預防針|發展|翻身|rop|視網膜|眼|篩檢|幾歲/;
const ASK_STAGE = /期(是|的)?(什麼|怎樣|怎麼樣|意思|代表|樣子)|什麼(是|叫)[^。?!]{0,12}\d期/;
const FOLLOW_UP = /^(那|這|它|所以|還有|然後)/;
const MAX_MODEL_STAGE = 3; // rop.html 的模型只畫到第 3 期
const PARTLY_TEXT = '你問的其他部分，這裡目前不能回答，請問寶寶的醫師或護理師。';
const LEVELS = { EMERGENCY: 'emergency', URGENT: 'urgent', EYE: 'eye' };
const BOUNDARIES = { MEDICINE: 'medicine', JUDGE: 'judge' };

export class AssistantModel {
  #articles;
  #topics;
  #retriever;
  #now;
  #reader;
  #slots = {};
  #waitingForAge = false;
  #lastArticle = null;

  /**
   * @param {{ read(question: string, previousArticle: string|null): Promise<object|null> }|null} reader null 代表只用規則
   * @param {() => Date} now 測試時可以固定今天的日期
   * @param {object[]} articles 能回答的文章；空的代表只計算矯正年齡
   */
  constructor(reader = null, now = () => new Date(), articles = GUIDE) {
    this.#articles = articles;
    this.#topics = new Set(articles.map((a) => topicOf(a.id)));
    this.#retriever = new Retriever(articles);
    this.#reader = reader;
    this.#now = now;
  }

  /**
   * @returns {Promise<{ kind: 'danger'|'answer'|'ask'|'unknown', title?: string, text: string[], sources: string[],
   *   tools: string[], articleId?: string, stage?: number, showForm?: boolean, related: string[] }>}
   */
  async ask(input) {
    const q = normalize(input);
    const warning = findWarning(q);
    if (warning) return this.#warn(warning);
    const plan = this.#plan(q);
    // 點選現成的問題時已經知道是哪一題，不用送出去
    const known = STARTERS.includes(input) || this.#articles.some((a) => a.title === input);
    const reading = known ? null : await this.#reader?.read(input, this.#lastArticle?.id ?? null);
    if (!reading) return this.#run(q, plan);
    if (LEVELS[reading.intent]) return this.#warn(LEVELS[reading.intent]);
    return this.#run(q, this.#planFrom(reading, plan));
  }

  #warn(level) {
    this.#waitingForAge = false;
    return AssistantModel.#reply({ kind: 'danger', level, ...WARNINGS[level] });
  }

  /** 直接用表單的資料計算，slots 同 correctedAge() 的輸入 */
  calculate(slots) {
    this.#slots = {};
    this.#waitingForAge = false;
    return this.#ageReply(slots);
  }

  /** 決定要用哪些工具 */
  #plan(q) {
    const slots = readSlots(q, today(this.#now()));
    const hasSlots = slots.birth != null || slots.due != null || slots.gaDays != null || slots.badDate;
    const wantsAge = WANT_AGE.test(q) && !NOT_AGE.test(q);
    const stage = Number(/第?(\d)期/.exec(q)?.[1]) || null;
    return {
      slots,
      stage,
      boundary: findBoundary(q),
      age: canCalculate(slots) || wantsAge || (this.#waitingForAge && hasSlots),
      model: this.#topics.has('rop') && WANT_MODEL.test(q),
      // 只是在給生日和週數時，不用再查資料
      search: !(canCalculate(slots) || wantsAge || (this.#waitingForAge && hasSlots)) || OTHER_TOPIC.test(q),
    };
  }

  /** 用 Claude 的判讀決定工具。數字以規則讀到的為準，規則沒讀到的才用 Claude 的 */
  #planFrom(reading, rules) {
    const birth = parseIsoDay(reading.birthDate);
    const due = parseIsoDay(reading.dueDate);
    const gaDays = reading.gestationWeeks == null ? null : reading.gestationWeeks * 7 + (reading.gestationDays ?? 0);
    const read = Object.fromEntries(Object.entries({ birth, due, gaDays }).filter(([, v]) => v != null));
    const slots = { ...read, ...rules.slots };
    if (birth != null || due != null) delete slots.badDate;
    const hasSlots = slots.birth != null || slots.due != null || slots.gaDays != null || slots.badDate;
    const article = this.#find(reading.articleId);
    const age = reading.intent === 'AGE' || canCalculate(slots) || (this.#waitingForAge && Boolean(hasSlots));
    return {
      slots,
      stage: rules.stage ?? reading.stage ?? null,
      // 規則認出是在問用藥時，不管 Claude 怎麼判讀都不回答
      boundary: rules.boundary === 'medicine' ? 'medicine' : BOUNDARIES[reading.intent] ?? null,
      age,
      model: this.#topics.has('rop') && reading.intent === 'MODEL',
      search: !age || article != null || reading.intent === 'JUDGE',
      article,
    };
  }

  /** plan.article 有值時直接用那篇；是 null 時代表 Claude 判斷沒有文章能回答；沒有這個欄位時用檢索 */
  #run(q, plan) {
    const parts = [];
    if (plan.age) {
      const reply = this.#ageReply(plan.slots, plan.search);
      parts.push(reply);
    } else {
      this.#waitingForAge = false;
      this.#slots = {};
    }

    if (plan.boundary === 'medicine') {
      parts.push(AssistantModel.#reply({ kind: 'answer', text: [BOUNDARY_TEXT.medicine] }));
    } else if (plan.model) {
      parts.push(this.#modelReply(plan.stage));
    } else if (plan.search) {
      const found = this.#search(q, plan);
      if (found.kind !== 'unknown' || !parts.length) parts.push(found);
    }
    // 算了年齡，但同一句還問了別的：要說清楚那部分沒有回答
    if (parts.length === 1 && plan.age && OTHER_TOPIC.test(q)) parts[0].text = [...parts[0].text, PARTLY_TEXT];
    return AssistantModel.#merge(parts);
  }

  #ageReply(slots, partial = false) {
    const known = { ...this.#slots, ...Object.fromEntries(Object.entries(slots).filter(([, v]) => v != null && v !== false)) };
    const { badDate, approx, ...input } = known;
    const base = { sources: ['hpaHome'], tools: [] };
    if (badDate) return this.#askAge('這個日期讀不出來，請再填一次。', {});
    if (!canCalculate(input)) {
      if (input.gaDays != null) return this.#askAge('還需要寶寶的出生日期。', input);
      if (input.birth != null) return this.#askAge('還需要出生週數（例如 28 週），或是預產期。', input);
      return this.#askAge('請告訴我寶寶的出生日期和出生週數，或直接填下面的表格。', input);
    }
    const result = correctedAge(input, today(this.#now()));
    if (result.error) return this.#askAge(result.error, {});
    this.#slots = {};
    this.#waitingForAge = false;
    if (result.term) return AssistantModel.#reply({ kind: 'answer', ...base, text: ['滿 37 週出生不算早產，看實際年齡就可以。'], ageResult: result });
    const text = [...result.text];
    if (approx) text.push('你只給了大概的月齡，所以結果是約略值；填出生日期會更準。');
    if (!partial && this.#topics.has('age')) text.push('看生長、發展和副食品用矯正年齡；打預防針看實際年齡。');
    return AssistantModel.#reply({ kind: 'answer', ...base, text, ageResult: result, related: this.#only(partial ? [] : ['age-until', 'age-food']) });
  }

  #askAge(message, slots) {
    this.#slots = slots;
    this.#waitingForAge = true;
    return AssistantModel.#reply({ kind: 'ask', text: [message], showForm: true });
  }

  #modelReply(stage) {
    const shown = stage && stage <= MAX_MODEL_STAGE;
    const text = stage && !shown
      ? ['3D 眼球只畫到第 3 期，沒有第 4、5 期（視網膜剝離）。可以先看第 3 期。']
      : [stage ? `可以在 3D 眼球看第 ${stage} 期的樣子。` : '可以用 3D 眼球看血管怎麼長、哪裡會出問題。'];
    return AssistantModel.#reply({ kind: 'answer', text, tools: ['rop'], stage: shown ? stage : stage ? MAX_MODEL_STAGE : null, related: this.#only(['rop-stages']) });
  }

  #search(q, plan) {
    // 「那要追蹤多久？」這種接續的問題，補上前一題的主題
    const own = dropNegated(q);
    const query = !Retriever.inTopic(own) && FOLLOW_UP.test(own) && this.#lastArticle ? normalize(this.#lastArticle.title) + own : own;
    const results = Retriever.inTopic(query) ? this.#retriever.search(query) : [];
    const stageArticle = plan.stage && ASK_STAGE.test(own) ? this.#find('rop-stages') : null;
    // 問「第 2 期是什麼」時，直接用分期那篇
    const article = plan.article !== undefined ? plan.article : stageArticle ?? (results[0]?.sure ? results[0].article : null);
    if (!article && plan.boundary === 'judge') {
      return AssistantModel.#reply({ kind: 'answer', text: [BOUNDARY_TEXT.judgeOnly], related: this.#only(['rop-signs', 'age-behind']) });
    }
    if (!article) {
      const close = results.slice(0, 3).map((r) => r.article.id);
      return AssistantModel.#reply({
        kind: 'unknown',
        text: [this.#unknownText(), UNSURE_TEXT],
        related: close.length ? close : this.#only(['age-what', 'rop-what']),
        showForm: !this.#articles.length && /年齡|早產/.test(own), // 問的是矯正年齡，至少可以幫忙算
      });
    }
    const topic = topicOf(article.id);
    this.#lastArticle = article;
    return AssistantModel.#reply({
      kind: 'answer',
      articleId: article.id,
      title: article.title,
      note: plan.boundary === 'judge' ? BOUNDARY_TEXT.judge : null,
      text: article.text,
      sources: article.sources,
      tools: article.tool && !(plan.age && article.tool === 'age') ? [article.tool] : [],
      stage: plan.stage && plan.stage <= MAX_MODEL_STAGE ? plan.stage : null,
      related: results.map((r) => r.article.id).filter((id, i) => results[i].sure && id !== article.id && id.startsWith(topic)).slice(0, 2),
    });
  }

  #unknownText() {
    if (!this.#articles.length) return '這裡目前只能計算矯正年齡，不回答其他問題。請問寶寶的醫師或護理師。';
    const names = { age: '「矯正年齡」', rop: '「早產兒視網膜病變（ROP）」' };
    return `我的資料裡找不到這題的答案。目前只能回答${[...this.#topics].map((t) => names[t]).join('和')}，其他問題請問寶寶的醫師或護理師。`;
  }

  #find(id) {
    return this.#articles.find((a) => a.id === id) ?? null;
  }

  /** 只留下現在能回答的文章 */
  #only(ids) {
    return ids.filter((id) => this.#find(id));
  }

  static #reply(r) {
    return { text: [], sources: [], tools: [], related: [], ...r };
  }

  /** 同時用了兩個工具時（例如算年齡＋查副食品），合成一則回答 */
  static #merge([first, second]) {
    if (!second) return first;
    return {
      ...second,
      ...(first.showForm ? { showForm: true } : {}),
      ...(first.ageResult ? { ageResult: first.ageResult } : {}),
      lead: first.text,
      sources: [...new Set([...second.sources, ...first.sources])],
    };
  }
}

/** 文章代碼 → 畫面上的問題 */
export const questionOf = (id) => GUIDE.find((a) => a.id === id).title;
