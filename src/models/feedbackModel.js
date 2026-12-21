// Model：回報資訊錯誤。驗證規則和後端 FeedbackRequest 一致，送出方式依設定決定。不碰 DOM。
import { ApiClient } from './apiClient.js';

export class FeedbackModel extends ApiClient {
  static CATEGORIES = {
    WRONG: '內容錯誤',
    OUTDATED: '資料過期（例如補助金額改了）',
    LINK: '連結失效',
    OTHER: '其他',
  };

  static LIMITS = { message: 1000, sourceUrl: 500, contact: 100 };

  #form;
  #line;

  /** @param {object} env Vite 打包時把 .env 的值寫進 import.meta.env */
  constructor(env = import.meta.env) {
    super(env.VITE_API_URL || null);
    this.#form = FeedbackModel.#safeUrl(env.VITE_FEEDBACK_FORM_URL);
    this.#line = FeedbackModel.#safeUrl(env.VITE_LINE_URL);
  }

  /** 目前可用的回報管道 */
  get channels() {
    return { api: this.base, form: this.#form, line: this.#line };
  }

  /** @returns {Record<string,string>} 欄位 → 錯誤訊息；空物件代表通過 */
  static validate(v) {
    const { CATEGORIES, LIMITS } = FeedbackModel;
    const errors = {};
    const msg = (v.message ?? '').trim();
    if (msg.length < 5) errors.message = '請說明哪裡有誤（至少 5 個字）';
    else if (msg.length > LIMITS.message) errors.message = `請在 ${LIMITS.message} 字以內`;
    if (!(v.category in CATEGORIES)) errors.category = '請選問題類型';
    const url = (v.sourceUrl ?? '').trim();
    if (url && !FeedbackModel.#safeUrl(url)) errors.sourceUrl = '來源網址要以 http:// 或 https:// 開頭';
    else if (url.length > LIMITS.sourceUrl) errors.sourceUrl = '網址太長';
    if ((v.contact ?? '').length > LIMITS.contact) errors.contact = `聯絡方式請在 ${LIMITS.contact} 字以內`;
    return errors;
  }

  /** 組成給後端的資料（欄位名稱和後端 FeedbackRequest 相同） */
  static toPayload(context, v) {
    return {
      page: context.page,
      targetCode: context.code ?? null,
      targetName: context.name ?? null,
      category: v.category,
      message: v.message.trim(),
      sourceUrl: v.sourceUrl.trim() || null,
      contact: v.contact.trim() || null,
      website: v.website ?? '', // 蜜罐欄位
    };
  }

  /** 給 Google 表單／LINE 用：把回報整理成一段可以貼上的文字 */
  static toText(context, v) {
    return [
      `【資訊回報】${context.name ?? ''}`,
      `頁面：${location.href}`,
      `類型：${FeedbackModel.CATEGORIES[v.category] ?? ''}`,
      `說明：${v.message.trim()}`,
      v.sourceUrl.trim() ? `正確資訊來源：${v.sourceUrl.trim()}` : null,
    ].filter(Boolean).join('\n');
  }

  /** 送到後端；失敗時丟出帶中文訊息的 Error */
  submit(payload) {
    return this.postJson('/api/feedback', payload, '連不上伺服器，請稍後再試，或改用下方其他管道');
  }

  static #safeUrl(s) {
    if (!s) return null;
    try {
      const u = new URL(s);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
    } catch {
      return null;
    }
  }
}
