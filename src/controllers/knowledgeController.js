// Controller：衛教知識。讀取已發布文章、開啟投稿對話框。後端沒設定時不提供投稿。
import { apiBase, validate, toPayload, fetchPublished, submit } from '../models/knowledgeModel.js';
import { KnowledgeView } from '../views/shared/knowledgeView.js';

export function createKnowledge() {
  const base = apiBase();
  let topic = null;

  const view = new KnowledgeView({
    async onSubmit(values) {
      const errors = validate(values);
      view.showErrors(errors);
      if (Object.keys(errors).length) return;
      view.setBusy(true);
      try {
        await submit(base, toPayload(topic, values));
        view.showDone();
      } catch (err) {
        view.showErrors(err.errors ?? {});
        view.showStatus(err.message, 'err');
        view.setBusy(false);
      }
    },
  });

  return {
    /** 有後端才開放投稿 */
    canSubmit: Boolean(base),
    /** @param {string} code 症狀代碼 */
    load: (code) => fetchPublished(base, code),
    /** @param {{ code?: string, name?: string }} ctx */
    open(ctx) {
      topic = ctx.code ?? null;
      view.open(ctx);
    },
  };
}
