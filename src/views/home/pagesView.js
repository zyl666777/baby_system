// View：把症狀圖解、寶寶紀錄等頁面放進首頁右側，不離開首頁。
// 連結的 href 仍是真正的頁面，所以搜尋引擎、另開分頁、沒有 JavaScript 時都照常運作。
import { el } from '../../utils/dom.js';

export class PagesView {
  #sections;

  /** @param {HTMLElement} main 裡面的 section.page 以 data-src 指定要放的頁面 */
  constructor(main) {
    this.#sections = [...main.querySelectorAll('.page')];
  }

  /** 要在 MenuView 之前啟動：先放好 iframe，MenuView 才能把焦點移過去 */
  start() {
    this.#open();
    window.addEventListener('hashchange', () => this.#open());
    document.addEventListener('click', (e) => this.#route(e));
  }

  /** 第一次打開才載入；之後切走再回來，畫面和填到一半的內容都還在 */
  #open() {
    const section = this.#sections.find((s) => `#${s.id}` === window.location.hash);
    if (!section || section.querySelector('iframe')) return;
    const frame = el('iframe', { title: section.getAttribute('aria-label'), src: section.dataset.src });
    frame.addEventListener('load', () => {
      section.classList.add('ready');
      frame.contentDocument?.addEventListener('click', (e) => this.#route(e));
    });
    section.append(frame);
  }

  /** 點到通往其他頁面的連結時，改成切換右側內容；按住 Ctrl 等另開分頁的操作不攔 */
  #route(e) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest?.('a[href]');
    if (!link || link.target === '_blank') return;
    const hash = this.#hashFor(link.href);
    if (!hash) return;
    e.preventDefault();
    window.location.hash = hash;
  }

  #hashFor(href) {
    const { origin, pathname, hash } = new URL(href);
    const same = (path) => {
      const url = new URL(path, window.location.href);
      return url.origin === origin && url.pathname === pathname;
    };
    const page = this.#sections.find((s) => same(s.dataset.src));
    if (page) return `#${page.id}`;
    return !hash && same('./index.html') ? '#home' : null;
  }
}
