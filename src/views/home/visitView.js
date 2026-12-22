// View：首頁頁尾的瀏覽人次。讀不到數字時整行不顯示。
export class VisitView {
  /** @param els { box, count } */
  constructor(els) {
    this.els = els;
  }

  /** @param {number|null} count */
  render(count) {
    this.els.count.textContent = count?.toLocaleString('zh-TW') ?? '';
    this.els.box.hidden = count == null;
  }
}
