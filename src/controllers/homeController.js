// Controller：形象首頁。部位預覽、最近更新、留言表單、瀏覽人次。
import { ContactModel } from '../models/contactModel.js';
import { VisitModel } from '../models/visitModel.js';
import { parts, symptoms } from '../data/symptoms.js';
import { $ } from '../utils/dom.js';
import { PartsView } from '../views/home/partsView.js';
import { UpdatesView } from '../views/home/updatesView.js';
import { ContactView } from '../views/home/contactView.js';
import { VisitView } from '../views/home/visitView.js';

const FIRST_PART = 'belly';

export class HomeController {
  #contact = new ContactModel();
  #visits = new VisitModel();
  #partsView;
  #contactView;
  #updatesView;
  #visitView;

  constructor() {
    const names = Object.fromEntries(Object.entries(parts).map(([id, p]) => [id, p.name]));
    this.#partsView = new PartsView({ lines: $('#lines'), parts: $('#parts'), caption: $('#cap') }, names, {
      onPick: (id) => this.#pick(id),
    });
    this.#updatesView = new UpdatesView({ checked: $('#checked'), log: $('#log') });
    this.#visitView = new VisitView({ box: $('#visits'), count: $('#visitCount') });
    this.#contactView = new ContactView({ form: $('#form'), send: $('#send'), status: $('#status'), count: $('#count') }, {
      validate: ContactModel.validateField,
      onSubmit: (values) => this.#submit(values),
      onCopy: (values) => navigator.clipboard.writeText(ContactModel.toText(values)),
    });
  }

  start() {
    this.#pick(FIRST_PART);
    this.#loadUpdates();
    this.#countVisit();
    return this;
  }

  #pick(id) {
    const names = symptoms.filter((s) => s.category === 'general' && s.parts.includes(id)).map((s) => s.name);
    this.#partsView.select(id, names);
  }

  async #countVisit() {
    this.#visits.record();
    this.#visitView.render(await this.#visits.total());
  }

  async #loadUpdates() {
    try {
      const res = await fetch('./data/updates.json', { cache: 'no-cache' });
      if (res.ok) this.#updatesView.render(await res.json());
    } catch { /* 讀不到就保留 HTML 裡的紀錄 */ }
  }

  async #submit(values) {
    const view = this.#contactView;
    if (!this.#contact.enabled) {
      view.showFailed('留言功能目前沒有開啟。');
      return;
    }
    view.setBusy(true);
    let error = null;
    try {
      await this.#contact.submit(values);
    } catch (err) {
      error = err;
    }
    view.setBusy(false); // 先停掉「還在送出」的計時，再顯示結果
    if (!error) {
      view.showDone();
      return;
    }
    if (error.errors?.contact) view.showError('email', error.errors.contact);
    if (error.errors?.message) view.showError('message', error.errors.message);
    view.showFailed(/[。！？]$/.test(error.message) ? error.message : `${error.message}。`);
  }
}
