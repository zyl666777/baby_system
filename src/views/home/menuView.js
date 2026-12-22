// View：首頁左側目錄。切換區塊由網址的 # 和 CSS 的 :target 負責，這裡只標示目前項目並移動焦點。

export class MenuView {
  /** @param els { menu, main, skip } */
  constructor(els) {
    this.els = els;
  }

  start() {
    this.#mark();
    window.addEventListener('hashchange', () => {
      this.#mark();
      window.scrollTo(0, 0);
      this.#focus(this.#current().querySelector('h1, h2')); // 讓鍵盤和螢幕報讀接著讀新的區塊
    });
    // 「跳到主要內容」不改網址，否則會切回首頁區塊
    this.els.skip.addEventListener('click', (e) => {
      e.preventDefault();
      this.#focus(this.#current().querySelector('h1, h2'));
    });
  }

  /** 目前顯示的區塊；網址沒有指定時是第一個 */
  #current() {
    const sections = [...this.els.main.children];
    return sections.find((s) => `#${s.id}` === window.location.hash) ?? sections[0];
  }

  #mark() {
    const { id } = this.#current();
    for (const a of this.els.menu.querySelectorAll('a')) {
      if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }

  #focus(node) {
    node.tabIndex = -1;
    node.focus({ preventScroll: true });
  }
}
