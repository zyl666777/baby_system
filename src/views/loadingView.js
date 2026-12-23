// View：症狀資料讀取中的提示。「正在載入」寫在 symptoms.html，程式還沒執行時就看得到。
const SLOW_MS = 6000; // 超過這個時間就說明為什麼要等（後端的免費資料庫會休眠）

export class LoadingView {
  #timer;

  /** @param {{ status: HTMLElement, list: HTMLElement }} els */
  constructor(els) {
    this.els = els;
    this.#timer = setTimeout(() => {
      els.status.textContent = '還在載入。伺服器剛啟動時可能要等一分鐘左右，請先不要關閉這個頁面。';
    }, SLOW_MS);
  }

  done() {
    clearTimeout(this.#timer);
    this.els.status.hidden = true;
  }

  fail() {
    clearTimeout(this.#timer);
    this.els.status.textContent = '症狀圖解打不開。請重新整理，或換一個瀏覽器（例如 Chrome、Safari）再試。';
    this.els.list.replaceChildren();
  }
}
