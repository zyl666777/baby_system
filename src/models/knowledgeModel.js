// Model：衛教知識。讀取已發布的文章、家長／醫護投稿。驗證規則和後端 KnowledgeDtos.Submission 一致。不碰 DOM。
import { ApiClient } from './apiClient.js';

export class KnowledgeModel extends ApiClient {
  static ROLES = { PARENT: '家長', MEDICAL: '醫護人員' };
  static LIMITS = { authorName: 50, title: 100, body: 3000, bodyMin: 20, sourceUrl: 500 };

  /** @param {string|null} base 後端網址；沒設定 VITE_API_URL 時為 null（只用本機資料、不開放投稿） */
  constructor(base = import.meta.env.VITE_API_URL || null) {
    super(base);
  }

  /** @returns {Record<string,string>} 欄位 → 錯誤訊息；空物件代表通過 */
  static validate(v) {
    const { ROLES, LIMITS } = KnowledgeModel;
    const errors = {};
    if (!(v.role in ROLES)) errors.role = '請選擇身分';
    const title = (v.title ?? '').trim();
    if (!title) errors.title = '請填標題';
    else if (title.length > LIMITS.title) errors.title = `標題請在 ${LIMITS.title} 字以內`;
    const body = (v.body ?? '').trim();
    if (body.length < LIMITS.bodyMin || body.length > LIMITS.body) errors.body = `內容請寫 ${LIMITS.bodyMin} 到 ${LIMITS.body} 字`;
    const url = (v.sourceUrl ?? '').trim();
    if (url && !/^https?:\/\/\S+$/.test(url)) errors.sourceUrl = '出處網址要以 http:// 或 https:// 開頭';
    if ((v.authorName ?? '').length > LIMITS.authorName) errors.authorName = `署名請在 ${LIMITS.authorName} 字以內`;
    return errors;
  }

  static toPayload(topicCode, v) {
    return {
      role: v.role,
      authorName: v.authorName.trim() || null,
      title: v.title.trim(),
      body: v.body.trim(),
      topicCode: topicCode ?? null,
      sourceUrl: v.sourceUrl.trim() || null,
      website: v.website ?? '', // 蜜罐欄位
    };
  }

  /** 已發布的文章；後端沒設定或連不上時回傳空陣列，不影響頁面 */
  fetchPublished(topic) {
    return this.getJson(`/api/knowledge?topic=${encodeURIComponent(topic)}`, []);
  }

  /** 投稿；失敗時丟出帶中文訊息的 Error */
  submit(payload) {
    return this.postJson('/api/knowledge/submissions', payload, '連不上伺服器，請稍後再試');
  }
}
