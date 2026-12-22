// Model：首頁留言。用後端現有的回報 API（/api/feedback），留言會出現在管理後台的回報列表。不碰 DOM。
import { ApiClient } from './apiClient.js';

export class ContactModel extends ApiClient {
  /** 表單選項 → 後端的回報類型 */
  static TOPICS = {
    fix: { label: '內容有誤或過期', category: 'WRONG' },
    work: { label: '審閱或合作', category: 'OTHER' },
    other: { label: '其他', category: 'OTHER' },
  };

  /** @param {object} env Vite 打包時把 .env 的值寫進 import.meta.env */
  constructor(env = import.meta.env) {
    super(env.VITE_API_URL || null);
  }

  /** 檢查一個欄位，回傳錯誤訊息；空字串代表通過（規則和後端 FeedbackRequest 一致） */
  static validateField(name, value) {
    const v = value.trim();
    if (name === 'email') {
      if (!v) return '請填 Email，我們才能回覆你。';
      if (v.length > 100) return 'Email 請在 100 字以內。';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : '這個 Email 少了 @ 或網域，請再檢查。';
    }
    if (v.length < 5) return '請寫下留言，至少 5 個字。';
    return v.length > 1000 ? '留言請在 1000 字以內。' : '';
  }

  static toText({ topic, email, message }) {
    return `【${ContactModel.TOPICS[topic].label}】\nEmail：${email.trim()}\n${message.trim()}`;
  }

  /** 送到後端；失敗時丟出帶中文訊息的 Error */
  submit({ topic, email, message, website }) {
    const { label, category } = ContactModel.TOPICS[topic];
    return this.postJson('/api/feedback', {
      page: 'OTHER',
      targetCode: 'home',
      targetName: `首頁留言：${label}`,
      category,
      message: message.trim(),
      sourceUrl: null,
      contact: email.trim(),
      website, // 蜜罐欄位
    }, '連不上伺服器，請稍後再試一次。');
  }
}
