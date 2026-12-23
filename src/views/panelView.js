// View：右側說明面板
import { el } from '../utils/dom.js';

export class PanelView {
  /** @param {{ onReport(sym): void, onShare(sym): void, canShare: boolean }} handlers */
  constructor(panelEl, handlers) {
    this.el = panelEl;
    this.handlers = handlers;
  }

  /**
   * 症狀衛教：這是什麼 → 相關部位 → 可能看到的徵兆 → 居家照護 → 依情況就醫（固定文字）
   * 不顯示「出現什麼就要就醫」的判斷，後端舊資料的 whenToSeeDoctor 也不顯示。
   */
  showSymptom(sym, note, partNames) {
    this.el.replaceChildren(...[
      el('h2', {}, sym.name),
      el('div', { class: 'part-tags', 'aria-label': '相關部位' },
        ...partNames.map((n) => el('span', { class: 'part-tag' }, n))),
      el('p', {}, sym.summary),
      el('h3', {}, '可能看到的徵兆'),
      el('ul', {}, ...sym.signs.map((x) => el('li', {}, x))),
      sym.care?.length ? el('h3', {}, '居家照護') : null,
      sym.care?.length ? el('ul', { class: 'care-cards' }, ...sym.care.map(PanelView.#careCard)) : null,
      sym.link ? el('p', {}, el('a', { class: 'nav-log', href: sym.link.href }, sym.link.text)) : null,
      el('section', { class: 'care-note' }, el('h3', {}, note.title), el('p', {}, note.text)),
      el('p', { class: 'muted small' }, '以上為一般衛教，不能取代醫師診斷。'),
      el('p', { class: 'small' }, el('a', { class: 'nav-log', href: './resources.html' }, '全國與各縣市衛教資源 →')),
      this.knowledgeSlot = el('section', { class: 'knowledge', hidden: true }),
      el('button', { type: 'button', class: 'report-link', onclick: () => this.handlers.onReport(sym) }, '內容有誤？回報給我們'),
      this.handlers.canShare
        ? el('button', { type: 'button', class: 'report-link', onclick: () => this.handlers.onShare(sym) }, '有相關衛教知識？分享給大家')
        : null,
    ].filter(Boolean));
  }

  /** 手機版的說明在清單上方，選了症狀後捲過去，不然像沒反應；電腦版說明就在旁邊，不捲動 */
  reveal() {
    if (!window.matchMedia('(max-width: 900px)').matches) return;
    const heading = this.el.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true }); // 讓螢幕報讀接著讀說明
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  /** 居家照護圖卡：圖片在 public/care，文字照樣是網頁文字，搜尋和螢幕報讀都讀得到 */
  static #careCard({ art, text }) {
    return el('li', {},
      el('img', { src: `${import.meta.env.BASE_URL}care/${art}.svg`, alt: '', width: 128, height: 96 }),
      el('span', {}, text));
  }

  /** 後端審閱發布的相關衛教知識；showSymptom 之後才呼叫 */
  showKnowledge(articles) {
    if (!this.knowledgeSlot) return;
    this.knowledgeSlot.hidden = !articles.length;
    this.knowledgeSlot.replaceChildren(
      el('h3', {}, '更多衛教知識'),
      ...articles.map((a) => el('article', { class: 'knowledge-item' },
        el('h4', {}, a.title),
        el('p', {}, a.body),
        el('p', { class: 'muted small' }, [
          a.authorName ? `${a.authorName}分享` : null,
          a.reviewedBy ? `${a.reviewedBy}審閱` : null,
        ].filter(Boolean).join('・'),
        a.sourceUrl && /^https?:\/\//.test(a.sourceUrl)
          ? el('a', { href: a.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, ' 出處 ↗') : null))));
  }

  /** 只選了部位、還沒選症狀 */
  showPart(partName) {
    this.el.replaceChildren(el('h2', {}, partName), el('p', { class: 'muted' }, '從左邊清單選一個項目看說明。'));
  }

  /** 早產兒對比模式的預設說明 */
  showPreemieIntro(c) {
    this.el.replaceChildren(
      el('h2', {}, `${c.weeks} 週出生的寶寶`),
      el('p', {}, `出生體重約 ${c.preemie.weight.toLocaleString()} 公克，大概是足月寶寶的 ${Math.round(c.weightRatio * 100)}%。器官還在發育，所以比足月寶寶更容易出現呼吸、腸胃、眼睛、腦部等問題。`),
      el('h3', {}, '矯正年齡'),
      el('p', {}, `評估早產兒的生長和發展時，通常用「矯正年齡」：實際年齡減去提早出生的週數。例如 ${c.weeks} 週出生、現在 6 個月大，矯正年齡約為 ${c.correctedAt6Months} 個月。`),
      el('p', { class: 'muted' }, '點左邊早產兒身上的部位，或從清單選一個問題看說明。'),
    );
  }

  /** 一般模式的預設說明 */
  showWelcome() {
    this.el.replaceChildren(el('h2', {}, '從寶寶開始'), el('p', { class: 'muted' }, '拖曳可以旋轉寶寶，滾輪縮放。點身上任一部位，看看那裡可能出現哪些症狀。'));
  }
}
