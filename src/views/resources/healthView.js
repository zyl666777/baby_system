// View：衛教資源。全國網站分組清單、目前縣市的衛生局卡、全台 22 縣市衛生局一覽。
import { el } from '../../utils/dom.js';

const ext = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, `${text} ↗`);
const search = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

export class HealthView {
  /** @param {{ national: HTMLElement, local: HTMLElement, all: HTMLElement }} nodes */
  constructor(nodes, handlers) {
    this.nodes = nodes;
    this.handlers = handlers;
  }

  renderNational(groups, source) {
    this.nodes.national.replaceChildren(
      el('div', { class: 'health-groups' },
        ...groups.map((g) => el('section', { class: 'health-group' },
          el('h3', {}, g.group),
          el('ul', { class: 'health-links' },
            ...g.links.map((l) => el('li', {}, ext(l.url, l.label), el('span', { class: 'muted small' }, l.desc))))))),
      sourceNote(source),
    );
  }

  /** 目前選的縣市：衛生局官網＋幾個常用主題的搜尋連結 */
  renderLocal(county, health, topics, source) {
    const office = health?.title ?? `${county.name}衛生局`;
    this.nodes.local.replaceChildren(...[
      el('div', { class: 'card-head' },
        el('h2', {}, `${county.name}衛教資源`),
        source.verified ? null : el('span', { class: 'tag warn' }, '網址待查證')),
      el('p', { class: 'muted small' }, '預防接種、兒童預防保健、發展評估等，多由縣市衛生局與各區衛生所提供。'),
      el('p', {}, health?.url ? ext(health.url, office) : ext(search(office), `搜尋${office}`)),
      el('ul', { class: 'links small' },
        ...topics.map((t) => el('li', {}, ext(search(`${county.name} ${t}`), `${county.name}${t}`)))),
    ].filter(Boolean));
  }

  /** 全台 22 縣市衛生局一覽，點縣市名稱切換上面的縣市 */
  renderAll(counties, healthById, currentId) {
    this.nodes.all.replaceChildren(...counties.map((c) => {
      const h = healthById[c.id];
      return el('li', { class: c.id === currentId ? 'on' : '' },
        el('button', { type: 'button', class: 'link', onclick: () => this.handlers.onCounty(c.id) }, c.name),
        h?.url ? ext(h.url, '衛生局') : ext(search(h?.title ?? `${c.name}衛生局`), '搜尋'));
    }));
  }
}

function sourceNote(source) {
  return el('p', { class: 'source small muted' },
    `網址整理於 ${source.checkedAt}${source.verified ? '' : '，尚待逐一查證'}。網站內容以各機關公告為準。`);
}
