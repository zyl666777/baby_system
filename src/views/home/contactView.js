// View：首頁留言表單。欄位錯誤、送出中、成功、失敗都在這裡顯示。
import { el } from '../../utils/dom.js';

const FIELDS = ['email', 'message'];
const SLOW_MS = 6000; // 超過這個時間就說明為什麼要等（後端的免費資料庫會休眠）

export class ContactView {
  #busy = false;
  #slowTimer;

  /**
   * @param els { form, send, status, count }
   * @param {{ validate(name, value): string, onSubmit(values), onCopy(values): Promise }} handlers
   */
  constructor(els, handlers) {
    this.els = els;
    this.handlers = handlers;
    els.form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.#busy) return;
      els.status.hidden = true;
      if (this.#checkAll()) handlers.onSubmit(this.values);
    });
    for (const name of FIELDS) {
      this.#field(name).addEventListener('input', () => {
        if (this.#field(name).hasAttribute('aria-invalid')) this.#check(name);
        this.#count();
      });
    }
    this.#count();
  }

  get values() {
    const f = this.els.form.elements;
    return { topic: f.topic.value, email: f.email.value, message: f.message.value, website: f.website.value };
  }

  #field(name) {
    return this.els.form.elements[name];
  }

  #count() {
    this.els.count.textContent = `${this.#field('message').value.length}／1000`;
  }

  #check(name) {
    return this.showError(name, this.handlers.validate(name, this.#field(name).value));
  }

  /** 全部檢查，游標移到第一個有錯的欄位 */
  #checkAll() {
    const bad = FIELDS.filter((name) => !this.#check(name));
    if (bad.length) this.#field(bad[0]).focus();
    return bad.length === 0;
  }

  /** @returns {boolean} 沒有錯誤 */
  showError(name, message = '') {
    const field = this.#field(name);
    document.getElementById(`${name}-e`).textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !message;
  }

  setBusy(busy) {
    this.#busy = busy;
    const { send } = this.els;
    send.textContent = busy ? '送出中…' : '送出留言';
    if (busy) send.setAttribute('aria-disabled', 'true');
    else send.removeAttribute('aria-disabled');
    clearTimeout(this.#slowTimer);
    if (busy) {
      this.#slowTimer = setTimeout(() => this.#show('還在送出', '伺服器剛啟動時可能要等一分鐘左右，請先不要關閉這個頁面。'), SLOW_MS);
    }
  }

  showDone() {
    this.els.form.reset();
    this.#count();
    this.#show('收到你的留言了', '需要回覆時，我們會寄信到你填的 Email。', { focus: true });
  }

  showFailed(reason) {
    const copy = el('button', { type: 'button', class: 'btn line' }, '複製留言內容');
    copy.addEventListener('click', async () => {
      try {
        await this.handlers.onCopy(this.values);
        copy.textContent = '已複製';
      } catch {
        copy.textContent = '無法複製，請手動選取';
      }
      setTimeout(() => (copy.textContent = '複製留言內容'), 2500);
    });
    this.#show('這則留言沒有送出', `${reason}你寫的內容還留在表單裡。`, { bad: true, focus: true, extra: copy });
  }

  #show(title, text, { bad = false, focus = false, extra = null } = {}) {
    const { status } = this.els;
    status.className = bad ? 'bad' : '';
    status.replaceChildren(...[el('strong', {}, title), el('p', {}, text), extra].filter(Boolean));
    status.hidden = false;
    if (focus) status.focus({ preventScroll: true });
    status.scrollIntoView({ block: 'nearest' });
  }
}
