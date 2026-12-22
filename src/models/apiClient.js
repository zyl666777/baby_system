// Model 共用的基底類別：和 Spring Boot 後端溝通（GET 讀資料、POST 送表單）。
// FeedbackModel、KnowledgeModel 繼承它，只需要寫各自的驗證規則與網址。不碰 DOM。

export class ApiClient {
  #base;

  /** @param {string|null} base 後端網址；null 代表沒有後端（只用本機資料） */
  constructor(base) {
    this.#base = base || null;
  }

  get base() {
    return this.#base;
  }

  /** 有沒有設定後端 */
  get enabled() {
    return Boolean(this.#base);
  }

  /** 讀取 JSON；沒有後端、連不上或回應錯誤時回傳 fallback，不影響頁面 */
  async getJson(path, fallback) {
    if (!this.#base) return fallback;
    try {
      const res = await fetch(`${this.#base}${path}`);
      return res.ok ? await res.json() : fallback;
    } catch {
      return fallback;
    }
  }

  /**
   * 送出 JSON；失敗時丟出帶中文訊息的 Error，err.errors 是後端回的欄位錯誤
   * @param {string} offlineMessage 連不上伺服器時的提示
   */
  async postJson(path, payload, offlineMessage) {
    let res;
    try {
      res = await fetch(`${this.#base}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new Error(offlineMessage);
    }
    if (res.ok) return;
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.message || `送出失敗（${res.status}）`);
    err.errors = data.errors || {};
    throw err;
  }
}
