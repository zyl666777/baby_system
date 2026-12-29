// Controller：早產兒衛教助理。家長的問題 → AssistantModel 回答 → ChatView 顯示。
import { GUIDE_SOURCES, STARTERS } from '../data/preemieGuide.js';
import { AssistantModel, questionOf } from '../models/assistant/assistantModel.js';
import { parseIsoDay } from '../models/assistant/correctedAge.js';
import { QuestionReader } from '../models/assistant/questionReader.js';
import { LogModel } from '../models/logModel.js';
import { $ } from '../utils/dom.js';
import { ChatView } from '../views/assistant/chatView.js';

export class AssistantController {
  #reader = new QuestionReader();
  #model = new AssistantModel(this.#reader);
  #busy = false;
  #view = new ChatView(
    { log: $('#chatLog'), form: $('#chatForm'), input: $('#chatInput'), starters: $('#starters'), privacy: $('#privacyNote') },
    {
      onAsk: (text) => this.#ask(text),
      onCalculate: (values) => this.#calculate(values),
      onUseProfile: () => this.#useProfile(),
    },
  );

  start() {
    this.#view.renderStarters(STARTERS);
    this.#view.showPrivacy(this.#reader.enabled);
    return this;
  }

  /** 上一題還沒回答完時不接新問題 */
  async #ask(text) {
    if (this.#busy) return;
    this.#busy = true;
    this.#view.setBusy(true, text);
    try {
      this.#show(text, await this.#model.ask(text));
    } finally {
      this.#busy = false;
      this.#view.setBusy(false);
    }
  }

  /** @param {{ birth: string, weeks: string, days: string }} values 表單欄位的文字 */
  #calculate({ birth, weeks, days }) {
    if (this.#busy) return;
    const gaDays = Number(weeks) * 7 + Number(days || 0);
    this.#show(`${birth} 出生，${weeks} 週${Number(days) ? `又 ${days} 天` : ''}`, this.#model.calculate({ birth: parseIsoDay(birth), gaDays }));
  }

  /** 「寶寶紀錄」裡的出生資料：按了按鈕才讀，只在這台裝置上使用 */
  #useProfile() {
    const { birthDate, gaWeeks } = this.#profile;
    this.#calculate({ birth: birthDate, weeks: String(gaWeeks), days: '' });
  }

  get #profile() {
    const p = new LogModel().profile;
    return p?.birthDate && p.gaWeeks ? p : null;
  }

  #show(question, reply) {
    this.#view.add(question, {
      ...reply,
      sources: reply.sources.map((id) => GUIDE_SOURCES[id]),
      related: reply.related.map(questionOf),
      canUseProfile: Boolean(reply.showForm && this.#profile),
    });
  }
}
