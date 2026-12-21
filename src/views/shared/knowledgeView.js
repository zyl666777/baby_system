// View：「分享衛教知識」對話框。樣式沿用回報對話框（feedback.css）。
import { el } from '../../utils/dom.js';
import { KnowledgeModel } from '../../models/knowledgeModel.js';
import './feedback.css';

const { ROLES, LIMITS } = KnowledgeModel;

export class KnowledgeView {
  /** @param {{ onSubmit(values): void }} handlers */
  constructor(handlers) {
    this.handlers = handlers;
    this.dialog = null;
  }

  build() {
    const field = (label, input, name, hint) =>
      el('label', { class: 'fb-field' }, el('span', {}, label), input,
        hint ? el('small', { class: 'fb-hint' }, hint) : null,
        el('small', { class: 'fb-err', dataset: { err: name } }));

    this.target = el('p', { class: 'fb-target' });
    this.form = el('form', { class: 'fb-form', noValidate: true },
      field('我是', el('select', { name: 'role' },
        ...Object.entries(ROLES).map(([v, label]) => el('option', { value: v }, label))), 'role'),
      field('署名（選填）', el('input', { name: 'authorName', maxLength: LIMITS.authorName, placeholder: '例如：王護理師、小寶媽媽' }), 'authorName'),
      field('標題', el('input', { name: 'title', maxLength: LIMITS.title, placeholder: '例如：新生兒洗澡的水溫' }), 'title'),
      field('內容', el('textarea', { name: 'body', rows: 6, maxLength: LIMITS.body,
        placeholder: '寫一般衛教或照護經驗，不寫個別寶寶的病情判斷' }), 'body'),
      field('出處網址（選填）', el('input', { name: 'sourceUrl', type: 'url', maxLength: LIMITS.sourceUrl,
        placeholder: 'https://（衛教單張、政府網站等）' }), 'sourceUrl', '附官方出處的內容會優先審閱'),
      el('input', { name: 'website', class: 'fb-hp', tabIndex: -1, autocomplete: 'off', 'aria-hidden': 'true' }),
    );
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handlers.onSubmit(this.values());
    });
    this.status = el('div', { class: 'fb-status', role: 'status', 'aria-live': 'polite' });
    this.actions = el('div', { class: 'fb-actions' });
    this.dialog = el('dialog', { class: 'fb-dialog', 'aria-labelledby': 'knTitle' },
      el('div', { class: 'fb-head' },
        el('h2', { id: 'knTitle' }, '分享衛教知識'),
        el('button', { type: 'button', class: 'fb-close', 'aria-label': '關閉', onclick: () => this.close() }, '✕')),
      this.target, this.form, this.status, this.actions,
      el('p', { class: 'fb-note' }, '投稿會先由管理者與醫護人員審閱，通過後才會出現在網站上。請不要填寫寶寶或家人的病歷、身分證字號等個人資料。'));
    this.dialog.addEventListener('click', (e) => { if (e.target === this.dialog) this.close(); });
    document.body.append(this.dialog);
  }

  /** @param {{ name?: string }} context 投稿的主題（例如症狀名稱） */
  open(context) {
    if (!this.dialog) this.build();
    this.form.reset();
    this.form.hidden = false;
    this.showErrors({});
    this.status.replaceChildren();
    this.target.textContent = context.name ? `主題：${context.name}` : '';
    this.actions.replaceChildren(el('button', { type: 'button', class: 'fb-btn primary', onclick: () => this.form.requestSubmit() }, '送出'));
    this.dialog.showModal();
    this.form.elements.title.focus();
  }

  close() {
    this.dialog?.close();
  }

  values() {
    const f = this.form.elements;
    return { role: f.role.value, authorName: f.authorName.value, title: f.title.value, body: f.body.value,
      sourceUrl: f.sourceUrl.value, website: f.website.value };
  }

  setBusy(busy) {
    this.actions.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  showErrors(errors) {
    this.form.querySelectorAll('[data-err]').forEach((s) => (s.textContent = errors[s.dataset.err] ?? ''));
    const first = Object.keys(errors)[0];
    if (first) this.form.elements[first]?.focus();
  }

  showStatus(text, kind = 'ok') {
    this.status.replaceChildren(el('p', { class: `fb-msg ${kind}` }, text));
  }

  showDone() {
    this.form.hidden = true;
    this.actions.replaceChildren(el('button', { type: 'button', class: 'fb-btn primary', onclick: () => this.close() }, '關閉'));
    this.showStatus('已收到，謝謝你的分享！審閱通過後會出現在網站上。');
  }
}
