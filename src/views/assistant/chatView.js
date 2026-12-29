// View：早產兒衛教助理的對話。只負責畫面，操作透過 handlers 回報。
import { el } from '../../utils/dom.js';

const PRIVACY = {
  local: '你輸入的文字只在這台裝置處理，不會送出，關掉頁面就清除。',
  ai: '你輸入的問題會送到本站伺服器，再交給 Anthropic 的 Claude 判斷你在問哪一題；本站不儲存問題內容。請不要輸入姓名、電話或病歷號碼。用表格算矯正年齡時，資料不會送出。',
};

export class ChatView {
  #waiting = null;

  /**
   * @param els { log, form, input, starters, privacy }
   * @param {{ onAsk(text), onCalculate(values), onUseProfile() }} handlers
   */
  constructor(els, handlers) {
    this.els = els;
    this.handlers = handlers;
    els.form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.#waiting) return; // 還在等上一題，先留著輸入的文字
      const text = els.input.value.trim();
      if (!text) return els.input.focus();
      els.input.value = '';
      handlers.onAsk(text);
    });
  }

  renderStarters(questions) {
    this.els.starters.replaceChildren(...this.#chips(questions));
  }

  /** @param {boolean} usesAi 輸入的文字會不會送到外部 */
  showPrivacy(usesAi) {
    this.els.privacy.textContent = usesAi ? PRIVACY.ai : PRIVACY.local;
  }

  /** 等待判讀時先顯示問題；危險徵兆不確定時也能馬上看到 119 的提醒 */
  setBusy(busy, question) {
    this.#waiting?.forEach((node) => node.remove());
    this.#waiting = busy
      ? [el('p', { class: 'ask' }, question), el('p', { class: 'chat-wait' }, '正在看你的問題。如果寶寶現在呼吸困難、發紫、抽搐或叫不醒，請不要等，立刻撥 119。')]
      : null;
    if (!busy) return;
    this.els.log.append(...this.#waiting);
    this.#waiting[1].scrollIntoView({ block: 'nearest' });
  }

  /** 加一組問題與回答，欄位見 AssistantModel.ask()；sources、related 已換成可顯示的內容 */
  add(question, reply) {
    const danger = reply.kind === 'danger';
    const node = el('article', { class: `reply${danger ? ' danger-reply' : ''}`, tabIndex: -1 },
      reply.lead ? el('div', { class: 'lead' }, ...reply.lead.map((t) => el('p', {}, t))) : null,
      reply.note ? el('p', { class: 'boundary' }, reply.note) : null,
      reply.title ? el('h3', {}, reply.title) : null,
      ...reply.text.map((t) => el('p', {}, t)),
      reply.showForm ? this.#ageForm(reply.canUseProfile) : null,
      this.#actions(reply, danger),
      this.#sources(reply.sources),
      reply.related.length ? el('div', { class: 'reply-related' },
        reply.kind === 'unknown' ? '你是不是想問' : '你可能還想問',
        el('div', { class: 'chat-chips' }, ...this.#chips(reply.related))) : null);
    if (danger) node.setAttribute('role', 'alert');
    this.els.log.append(el('p', { class: 'ask' }, question), node);
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  }

  #chips(questions) {
    return questions.map((q) => el('button', { type: 'button', onclick: () => this.handlers.onAsk(q) }, q));
  }

  #actions({ tools, stage, level }, danger) {
    const items = [];
    if (danger && level === 'emergency') items.push(el('a', { class: 'primary', href: 'tel:119' }, '撥 119'));
    // 另開分頁，對話才會留著
    if (tools.includes('rop')) {
      items.push(el('a', { class: 'primary', href: `./rop.html${stage ? `?stage=${stage}` : ''}`, target: '_blank', rel: 'noopener' },
        stage ? `打開 3D 眼球（第 ${stage} 期）` : '打開 3D 眼球'));
    }
    if (tools.includes('log')) items.push(el('a', { class: 'primary', href: './log.html', target: '_blank', rel: 'noopener' }, '打開寶寶紀錄'));
    if (tools.includes('age')) items.push(el('button', { type: 'button', onclick: () => this.handlers.onAsk('幫我算矯正年齡') }, '幫我算矯正年齡'));
    return items.length ? el('div', { class: 'btns' }, ...items) : null;
  }

  #sources(sources) {
    if (!sources.length) return null;
    return el('div', { class: 'reply-sources' }, '資料來源', el('ul', {}, ...sources.map((s) => el('li', {},
      el('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title), `，${s.publisher}（${s.checkedAt} 查閱）`))));
  }

  #ageForm(canUseProfile) {
    const birth = el('input', { type: 'date', required: true });
    const weeks = el('input', { type: 'number', min: 22, max: 42, required: true, inputMode: 'numeric' });
    const days = el('input', { type: 'number', min: 0, max: 6, inputMode: 'numeric', placeholder: '0' });
    const form = el('form', { class: 'age-form' },
      el('label', {}, '出生日期', birth),
      el('label', {}, '出生週數', weeks),
      el('label', {}, '又幾天（可不填）', days),
      el('button', { type: 'submit', class: 'primary' }, '計算'),
      canUseProfile ? el('button', { type: 'button', onclick: () => this.handlers.onUseProfile() }, '用寶寶紀錄的資料') : null);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handlers.onCalculate({ birth: birth.value, weeks: weeks.value, days: days.value });
    });
    return form;
  }
}
