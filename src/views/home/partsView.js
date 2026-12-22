// View：首頁主圖。點寶寶的部位或旁邊的名稱，下方列出那個部位的常見症狀。
import { el, svgEl } from '../../utils/dom.js';

// 圖上的座標（viewBox 900 × 1040）。at：指示線起點；y：名稱的高度；hit：可以點的範圍，越後面的疊在越上層
const LAYOUT = {
  head: { at: [445, 165], y: 166, hit: [['circle', { cx: 305, cy: 217, r: 208 }]] },
  chest: { at: [365, 500], y: 437, hit: [['ellipse', { cx: 295, cy: 500, rx: 150, ry: 115 }]] },
  arms: { at: [500, 610], y: 562, hit: [['path', { d: 'M110 440L75 640M470 440L505 690', 'stroke-width': 100 }]] },
  belly: { at: [330, 690], y: 686, hit: [['ellipse', { cx: 297, cy: 690, rx: 172, ry: 100 }]] },
  diaper: { at: [430, 810], y: 811, hit: [['ellipse', { cx: 307, cy: 800, rx: 172, ry: 80 }]] },
  legs: { at: [385, 900], y: 936, hit: [['path', { d: 'M65 895L160 850M270 930L390 870', 'stroke-width': 110 }]] },
};
const STACK = ['diaper', 'belly', 'chest', 'arms', 'legs', 'head'];

export class PartsView {
  /**
   * @param els { lines: SVGElement, parts, caption }
   * @param {Record<string, string>} names 部位 id → 名稱
   * @param {{ onPick(id) }} handlers
   */
  constructor(els, names, handlers) {
    this.els = els;
    this.names = names;
    els.lines.replaceChildren(
      ...STACK.map((id) => {
        const g = svgEl('g', { class: 'hit', 'data-part': id });
        g.append(...LAYOUT[id].hit.map(([tag, attrs]) => svgEl(tag, attrs)));
        return g;
      }),
      ...Object.entries(LAYOUT).map(([id, { at, y }]) => {
        const g = svgEl('g', { 'data-line': id });
        g.append(svgEl('path', { class: 'lead-line', d: `M${at}L622 ${y}` }), svgEl('circle', { class: 'dot', cx: at[0], cy: at[1], r: 9 }));
        return g;
      }),
    );
    els.parts.replaceChildren(...Object.entries(LAYOUT).map(([id, { y }]) => el('button', {
      type: 'button', dataset: { part: id }, style: { top: `${y / 10.4}%` },
    }, names[id])));
    for (const box of [els.lines, els.parts]) {
      box.addEventListener('click', (e) => {
        const target = e.target.closest('[data-part]');
        if (target) handlers.onPick(target.dataset.part);
      });
    }
  }

  /** @param {string[]} symptomNames */
  select(id, symptomNames) {
    this.els.parts.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.part === id));
    this.els.lines.querySelectorAll('[data-line]').forEach((g) => g.classList.toggle('on', g.dataset.line === id));
    this.els.caption.replaceChildren(
      el('strong', {}, this.names[id]), `常見的症狀有${symptomNames.join('、')}。`, el('br'),
      el('a', { href: './symptoms.html' }, '到 3D 圖解看說明'),
    );
  }
}
