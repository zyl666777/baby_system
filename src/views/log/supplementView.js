// View：營養品圖卡。點一張卡記一次；用量由家長依醫囑填寫，下次會自動帶入。
import { el, svgEl } from '../../utils/dom.js';

// 圖卡的插圖（viewBox 96 × 72）：[標籤, 屬性, 文字]
const ART = {
  vitamin: [
    ['rect', { x: 41, y: 4, width: 14, height: 15, rx: 6, fill: '#c98a3c' }],
    ['rect', { x: 36, y: 18, width: 24, height: 8, rx: 2, fill: '#a86f2b' }],
    ['rect', { x: 28, y: 26, width: 40, height: 42, rx: 8, fill: '#f0b75e' }],
    ['rect', { x: 28, y: 36, width: 40, height: 22, fill: '#fffaf0' }],
    ['circle', { cx: 48, cy: 47, r: 7, fill: '#ef9a3d' }],
    ['path', { d: 'M48 42v10M43 47h10', stroke: '#fff', 'stroke-width': 1.5 }],
  ],
  iron: [
    ['path', { d: 'M48 5C40 19 28 30 28 45a20 20 0 0 0 40 0C68 30 56 19 48 5Z', fill: '#a9654f' }],
    ['path', { d: 'M35 45a13 13 0 0 0 8 12', stroke: '#d9a797', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }],
    ['text', { x: 49, y: 50, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#fff' }, 'Fe'],
  ],
  fortifier: [
    ['path', { d: 'M27 12c0-10 10-10 10 0Z', fill: '#d8b48c' }],
    ['rect', { x: 19, y: 12, width: 26, height: 8, rx: 2, fill: '#6aa6d8' }],
    ['rect', { x: 17, y: 20, width: 30, height: 48, rx: 8, fill: '#fff', stroke: '#6aa6d8', 'stroke-width': 2 }],
    ['path', { d: 'M18 38h28v22a7 7 0 0 1-7 7H25a7 7 0 0 1-7-7Z', fill: '#f7e7c6' }],
    ['path', { d: 'M38 34h8M38 42h8M38 50h8', stroke: '#6aa6d8', 'stroke-width': 2 }],
    ['path', { d: 'M56 26h26v42H56Z', fill: '#8fbce0' }],
    ['path', { d: 'M56 26h26v6H56Z', fill: '#5f97c6' }],
    ['path', { d: 'M69 42v14M62 49h14', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }],
  ],
  probiotic: [
    ['circle', { cx: 48, cy: 36, r: 31, fill: '#cfe6d3', stroke: '#79ab84', 'stroke-width': 2 }],
    ['path', { d: 'M32 27l10-7M55 20l9 9M30 44l12 6M52 41l13-4M50 57l10-5', stroke: '#5d9a6b', 'stroke-width': 8, 'stroke-linecap': 'round' }],
    ['path', { d: 'M46 33h.1M68 46h.1M25 35h.1M42 60h.1', stroke: '#5d9a6b', 'stroke-width': 5, 'stroke-linecap': 'round' }],
  ],
};

export class SupplementView {
  #cards = new Map();

  /**
   * 圖卡只建立一次，之後只更新文字，家長正在輸入的用量才不會被洗掉。
   * @param els { cards, week }
   * @param {{ onAdd(id, amount), onAmountChange(id, amount) }} handlers
   * @param options [{ id, label }]
   * @param {number} maxAmount 用量最多幾個字
   */
  constructor(els, handlers, options, maxAmount) {
    this.els = els;
    this.options = options;
    els.cards.replaceChildren(...options.map(({ id, label }) => {
      const art = svgEl('svg', { viewBox: '0 0 96 72', 'aria-hidden': 'true' });
      art.append(...ART[id].map((shape) => svgEl(...shape)));
      const status = el('span', { class: 'supp-status' });
      const amount = el('input', {
        type: 'text', maxLength: maxAmount, autocomplete: 'off', placeholder: '用量（依醫囑）', 'aria-label': `${label}的用量（依醫囑，可不填）`,
        onchange: () => handlers.onAmountChange(id, amount.value),
      });
      const card = el('div', { class: `supp ${id}` },
        el('button', { type: 'button', onclick: () => handlers.onAdd(id, amount.value) }, art, el('b', {}, label), status),
        amount);
      this.#cards.set(id, { card, status, amount });
      return card;
    }));
  }

  /** @param {Record<string, string>} amounts 每種營養品上次填的用量 */
  setAmounts(amounts) {
    for (const [id, { amount }] of this.#cards) amount.value = amounts[id] ?? '';
  }

  /** @param {Record<string, string[]>} times 今天每種營養品的紀錄時間（由早到晚） */
  renderToday(times) {
    for (const [id, { card, status }] of this.#cards) {
      const list = times[id] ?? [];
      card.classList.toggle('done', list.length > 0);
      status.textContent = list.length ? `✓ 今天 ${list.length} 次・${list.at(-1)}` : '點一下記錄';
    }
  }

  /** 最近幾天每天吃了幾次；只列有紀錄的營養品。@param days [{ date, supplements }]（由舊到新，最後一天是今天） */
  renderWeek(days) {
    const used = this.options.filter((o) => days.some((d) => d.supplements[o.id]));
    this.els.week.hidden = !used.length;
    if (!used.length) return;
    const dayLabel = (d, i) => (i === days.length - 1 ? '今天' : `${d.date.getMonth() + 1}/${d.date.getDate()}`);
    this.els.week.replaceChildren(
      el('caption', {}, '營養品次數'),
      el('thead', {}, el('tr', {}, el('td', {}), ...days.map((d, i) => el('th', { scope: 'col' }, dayLabel(d, i))))),
      el('tbody', {}, ...used.map((o) => el('tr', {},
        el('th', { scope: 'row' }, o.label),
        ...days.map((d) => {
          const n = d.supplements[o.id];
          return el('td', {}, n ? el('i', {}, String(n)) : '–');
        })))),
    );
  }
}
