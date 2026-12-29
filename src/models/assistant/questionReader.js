// Model：請後端的 Claude 判讀家長在問哪一題。只拿回分類結果，答案仍由 AssistantModel 引用衛教原文。
// 沒開啟、連不上、逾時或次數用完都回傳 null，由 AssistantModel 改用規則版。
import { ApiClient } from '../apiClient.js';

const TIMEOUT = 15000; // 比後端等 Claude 的 12 秒稍長
const PAUSE = 60000; // 失敗後先停一分鐘，免得每一題都讓家長白等

export class QuestionReader extends ApiClient {
  #on;
  #pausedUntil = 0;

  constructor(env = import.meta.env) {
    super(env.VITE_API_URL || null);
    this.#on = env.VITE_ASSISTANT_AI === 'on';
  }

  /** 有開啟時，家長輸入的文字會送到外部，畫面必須說明 */
  get enabled() {
    return super.enabled && this.#on;
  }

  /** @returns {Promise<object|null>} 後端 QuestionReading 的內容 */
  async read(question, previousArticle) {
    if (!this.enabled || Date.now() < this.#pausedUntil) return null;
    try {
      const res = await fetch(`${this.base}/api/assistant/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, previousArticle }),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      if (res.ok) return await res.json();
    } catch {
      // 連不上或逾時：和回應錯誤一樣處理
    }
    this.#pausedUntil = Date.now() + PAUSE;
    return null;
  }
}
