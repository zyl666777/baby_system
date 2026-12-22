// Model：瀏覽人次。用 GoatCounter 計數，不經過後端和資料庫。不碰 DOM。
// 直接呼叫它的網址，不載入第三方程式，所以對方讀不到寶寶紀錄（localStorage）。
import { GOATCOUNTER_CODE } from '../data/siteConfig.js';

export class VisitModel {
  /** 五個頁面共用一個名稱，同一個人連續看好幾頁只算一次 */
  static #PATH = 'site';

  #base;

  constructor(code = GOATCOUNTER_CODE) {
    this.#base = code ? `https://${code}.goatcounter.com` : null;
  }

  /** 記一次瀏覽；本機開發和自動化瀏覽器不計，失敗不影響頁面 */
  async record() {
    if (!this.#base || navigator.webdriver || VisitModel.#isLocal(location.hostname)) return;
    const query = new URLSearchParams({ p: `/${VisitModel.#PATH}`, t: '全站瀏覽', rnd: Math.random().toString(36).slice(2, 7) });
    try {
      await fetch(`${this.#base}/count?${query}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true });
    } catch { /* 被擋廣告外掛擋下或連不上就不計 */ }
  }

  /** 累計人次（含千分位的文字）；沒有設定、還沒有資料或讀不到時回傳 null */
  async total() {
    if (!this.#base) return null;
    try {
      const res = await fetch(`${this.#base}/counter/${VisitModel.#PATH}.json`, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      return res.ok ? (await res.json()).count ?? null : null;
    } catch {
      return null;
    }
  }

  static #isLocal(host) {
    return host === 'localhost' || host === '[::1]' || /^(127|10|192\.168)\./.test(host);
  }
}
