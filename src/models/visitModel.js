// Model：瀏覽人次。用 Abacus 計數，不經過後端和資料庫。不碰 DOM。
// 只呼叫它的網址，不載入第三方程式，所以對方讀不到寶寶紀錄（localStorage）。
import { VISIT_COUNTER } from '../data/siteConfig.js';

export class VisitModel {
  /** 每天從臺灣時間幾點開始計數，到 24:00 為止；scripts/record-visits.mjs 用同一個值換日 */
  static START_HOUR = 8;
  /** localStorage 裡記著這台裝置上次計數的日期，五個頁面共用，一天只算一次 */
  static #STORAGE_KEY = 'visitCountedOn';

  #counter;

  constructor(counter = VISIT_COUNTER) {
    this.#counter = counter;
  }

  /** 需要的話記一次瀏覽，回傳新的累計人次；這次不用計或連不上時回傳 null */
  async record() {
    const today = VisitModel.taipeiDate(new Date());
    if (!this.#counter || !VisitModel.isOpen() || navigator.webdriver || VisitModel.#isLocal(location.hostname)) return null;
    if (VisitModel.#countedOn() === today) return null;
    VisitModel.#setCountedOn(today); // 先記下來，同時開好幾頁也不會重複計
    const total = await this.#request('hit');
    if (total === null) VisitModel.#setCountedOn(''); // 沒計到，下次開頁面再試
    return total;
  }

  /** 只讀取累計人次；還沒有資料或連不上時回傳 null */
  async total() {
    return this.#counter ? this.#request('get') : null;
  }

  async #request(action) {
    try {
      const res = await fetch(`${this.#counter.api}/${action}/${this.#counter.name}`, { credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true });
      const { value } = res.ok ? await res.json() : {};
      return Number.isInteger(value) ? value : null;
    } catch {
      return null;
    }
  }

  /** 現在是不是計數時段；看臺灣時間（UTC+8），和訪客所在時區無關 */
  static isOpen(now = new Date()) {
    return (now.getUTCHours() + 8) % 24 >= VisitModel.START_HOUR;
  }

  /** 臺灣時間的日期，格式 YYYY-MM-DD */
  static taipeiDate(now) {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(now);
  }

  // 瀏覽器封鎖 localStorage 時，讀寫會丟出錯誤，當成沒有計過
  static #countedOn() {
    try {
      return localStorage.getItem(VisitModel.#STORAGE_KEY);
    } catch {
      return null;
    }
  }

  static #setCountedOn(date) {
    try {
      localStorage.setItem(VisitModel.#STORAGE_KEY, date);
    } catch { /* 存不了就算了 */ }
  }

  static #isLocal(host) {
    return host === 'localhost' || host === '[::1]' || /^(127|10|192\.168)\./.test(host);
  }
}
