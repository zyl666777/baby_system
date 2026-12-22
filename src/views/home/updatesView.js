// View：首頁「最近更新」。讀不到每日檢查結果時，保留 HTML 裡寫好的紀錄。
import { el } from '../../utils/dom.js';

const SHOW = 6;

export class UpdatesView {
  /** @param els { checked, log } */
  constructor(els) {
    this.els = els;
  }

  /** @param data public/data/updates.json 的內容 */
  render({ checkedAt, total, reached, log }) {
    if (log?.length) {
      this.els.log.replaceChildren(...log.slice(0, SHOW).map((x) => el('li', {}, el('time', { dateTime: x.date }, x.date), el('span', {}, x.text))));
    }
    if (checkedAt) {
      const when = new Date(checkedAt).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'long', timeStyle: 'short' });
      this.els.checked.textContent = `上次自動檢查：${when}，${total} 個來源中有 ${reached} 個連得到。`;
      this.els.checked.hidden = false;
    }
  }
}
