// 每個頁面上方與下方的跑馬燈：上方「有問題請撥 119」與諮詢專線、下方衛教資訊。
// 用 CSS 動畫捲動（不用已淘汰的 <marquee>）；系統設定「減少動態效果」時改成靜止顯示第一則。
import { el } from '../../utils/dom.js';
import { TOP, BOTTOM } from '../../data/tickerItems.js';
import './infoTicker.css';

export class InfoTicker {
  /** 一組文字重複幾次，要夠寬才能填滿大螢幕 */
  static REPEAT = 2;

  #label;
  #items;
  #position;

  /**
   * @param {{ label: string, items: string[] }} content
   * @param {'top'|'bottom'} position
   */
  constructor({ label, items }, position) {
    this.#label = label;
    this.#items = items;
    this.#position = position;
    this.element = this.#build();
  }

  /** 捲動一圈的時間，則數越多越久 */
  get duration() {
    return `${this.#items.length * 9}s`;
  }

  /** 上方插在 body 最前面，下方接在最後面 */
  mount(parent = document.body) {
    if (this.#position === 'top') parent.prepend(this.element);
    else parent.append(this.element);
    return this;
  }

  /** 在目前頁面放上、下兩條跑馬燈 */
  static mountAll() {
    new InfoTicker(TOP, 'top').mount();
    new InfoTicker(BOTTOM, 'bottom').mount();
    document.body.classList.add('has-ticker');
  }

  #group() {
    return el('div', { class: 'ticker-group' },
      ...Array.from({ length: InfoTicker.REPEAT }, () => this.#items).flat().map((t) => el('span', {}, t)));
  }

  #build() {
    return el('div', { class: `ticker ticker-${this.#position}`, role: 'note', 'aria-label': `${this.#label}：${this.#items.join('；')}` },
      el('strong', { class: 'ticker-label', 'aria-hidden': 'true' }, this.#label),
      el('div', { class: 'ticker-window', 'aria-hidden': 'true' },
        // 兩組一模一樣的文字接在一起，捲到一半時剛好無縫接回開頭；螢幕閱讀器只念 aria-label 一次
        el('div', { class: 'ticker-track', style: { '--dur': this.duration } }, this.#group(), this.#group())));
  }
}
