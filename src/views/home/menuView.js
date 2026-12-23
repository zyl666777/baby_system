// View：首頁左側導覽列。切換區塊由網址的 # 和 CSS 的 :target 負責，這裡標示目前項目、移動焦點、收起與展開。

export class MenuView {
  #sectionsClosed = false; // 看首頁區塊時，使用者有沒有自己把導覽列收起來

  /** @param els { side, main, skip, toggle } */
  constructor(els) {
    this.els = els;
  }

  start() {
    this.#update();
    window.addEventListener('hashchange', () => {
      this.#update();
      window.scrollTo(0, 0);
      this.#focusCurrent(); // 讓鍵盤和螢幕報讀接著讀新的區塊
    });
    this.els.toggle.addEventListener('click', () => {
      const closed = !document.body.classList.contains('side-closed');
      if (!this.#isPage) this.#sectionsClosed = closed;
      this.#setClosed(closed);
    });
    // 「跳到主要內容」不改網址，否則會切回首頁區塊
    this.els.skip.addEventListener('click', (e) => {
      e.preventDefault();
      this.#focusCurrent();
    });
  }

  /** 目前顯示的區塊；網址沒有指定時是第一個 */
  get #current() {
    const sections = [...this.els.main.children];
    return sections.find((s) => `#${s.id}` === window.location.hash) ?? sections[0];
  }

  get #isPage() {
    return this.#current.classList.contains('page');
  }

  #update() {
    const { id, dataset } = this.#current;
    for (const a of this.els.side.querySelectorAll('nav a')) {
      if ([`#${id}`, dataset.src].includes(a.getAttribute('href'))) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    document.body.classList.toggle('on-page', this.#isPage);
    this.#setClosed(this.#isPage || this.#sectionsClosed); // 打開功能頁時自動收起，讓出空間
  }

  #setClosed(closed) {
    document.body.classList.toggle('side-closed', closed);
    this.els.toggle.setAttribute('aria-expanded', String(!closed));
    this.els.toggle.querySelector('span').textContent = closed ? '選單' : '收起';
  }

  #focusCurrent() {
    const node = this.#current.querySelector('h1, h2, iframe');
    if (node.tagName !== 'IFRAME') node.tabIndex = -1;
    node.focus({ preventScroll: true });
  }
}
