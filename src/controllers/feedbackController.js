// Controller：回報資訊錯誤。症狀頁和育兒資源頁共用。
import { FeedbackModel } from '../models/feedbackModel.js';
import { FeedbackView } from '../views/shared/feedbackView.js';

export class FeedbackController {
  #model = new FeedbackModel();
  #view;
  /** @type {{ page: 'SYMPTOM'|'RESOURCE', code?: string, name?: string } | null} */
  #context = null;

  constructor() {
    this.#view = new FeedbackView({
      onSubmit: (values) => this.#submit(values),
      onCopy: (values) => this.#copy(values),
    });
  }

  /** 打開回報視窗 */
  open(context) {
    this.#context = context;
    this.#view.open(context, this.#model.channels);
  }

  /** 驗證並顯示錯誤；通過時回傳 true */
  #check(values) {
    const errors = FeedbackModel.validate(values);
    this.#view.showErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async #submit(values) {
    if (!this.#check(values) || !this.#model.enabled) return;
    const view = this.#view;
    view.setBusy(true);
    try {
      await this.#model.submit(FeedbackModel.toPayload(this.#context, values));
      view.showDone();
    } catch (err) {
      view.showErrors(err.errors ?? {});
      view.showStatus(err.message, 'err');
      view.setBusy(false);
    }
  }

  async #copy(values) {
    if (!this.#check(values)) return;
    try {
      await navigator.clipboard.writeText(FeedbackModel.toText(this.#context, values));
      this.#view.showStatus('已複製，請貼到表單或 LINE 訊息裡送出。');
    } catch {
      this.#view.showStatus('瀏覽器不允許自動複製，請自行選取文字複製。', 'err');
    }
  }
}
