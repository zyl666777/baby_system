// Controller：衛教知識。讀取已發布文章、開啟投稿對話框。後端沒設定時不提供投稿。
import { KnowledgeModel } from '../models/knowledgeModel.js';
import { KnowledgeView } from '../views/shared/knowledgeView.js';

export class KnowledgeController {
  #model = new KnowledgeModel();
  #view;
  #topic = null;

  constructor() {
    this.#view = new KnowledgeView({ onSubmit: (values) => this.#submit(values) });
  }

  /** 有後端才開放投稿 */
  get canSubmit() {
    return this.#model.enabled;
  }

  /** @param {string} code 症狀代碼 */
  load(code) {
    return this.#model.fetchPublished(code);
  }

  /** @param {{ code?: string, name?: string }} ctx */
  open(ctx) {
    this.#topic = ctx.code ?? null;
    this.#view.open(ctx);
  }

  async #submit(values) {
    const view = this.#view;
    const errors = KnowledgeModel.validate(values);
    view.showErrors(errors);
    if (Object.keys(errors).length) return;
    view.setBusy(true);
    try {
      await this.#model.submit(KnowledgeModel.toPayload(this.#topic, values));
      view.showDone();
    } catch (err) {
      view.showErrors(err.errors ?? {});
      view.showStatus(err.message, 'err');
      view.setBusy(false);
    }
  }
}
