// View：嬰兒紀錄卡。把寶寶資料、最近的生長量測、最近 7 天的餵食與尿布整理成一張卡，
// 可以列印或存成 PDF，帶去健兒門診、預防接種時給醫護人員參考。
import { el } from '../../utils/dom.js';

export class BabyCardView {
  /** @param {{ onSaveNote(text), onPrint() }} handlers */
  constructor(cardEl, handlers) {
    this.el = cardEl;
    this.handlers = handlers;
  }

  /**
   * @param data {
   *   profile, ageText, growth: { weight: { value, date }, ... }, metrics,
   *   average: { days, feeds, wet, dirty }, stool: { label, date } | null,
   *   supplements: [{ label, days, amount }], note, printedAt: string }
   */
  render(data) {
    const { profile } = data;
    if (!profile) {
      this.el.replaceChildren(el('h2', {}, '嬰兒紀錄卡'), el('p', { class: 'muted' }, '先在上方建立寶寶資料，紀錄卡就會自動整理出來。'));
      return;
    }
    const row = (k, v) => el('div', { class: 'bc-row' }, el('dt', {}, k), el('dd', {}, v ?? '—'));
    const sex = profile.sex === 'M' ? '男' : profile.sex === 'F' ? '女' : null;
    const growthRows = Object.entries(data.metrics).map(([k, m]) => {
      const g = data.growth[k];
      return row(m.label, g ? `${g.value} ${m.unit}（${g.date}）` : null);
    });
    const a = data.average;

    const note = el('textarea', { rows: 3, maxLength: 500, placeholder: '例如：想問醫師的問題、過敏、正在使用的藥物', value: data.note });
    const noteForm = el('form', { class: 'bc-note' },
      el('label', {}, '給醫護人員的備註', note),
      el('button', { type: 'submit' }, '儲存備註'));
    noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handlers.onSaveNote(note.value);
    });

    this.el.replaceChildren(
      el('div', { class: 'card-head' },
        el('h2', {}, '嬰兒紀錄卡'),
        el('button', { type: 'button', class: 'primary no-print', onclick: () => this.handlers.onPrint() }, '列印／存成 PDF')),
      el('div', { class: 'bc-grid' },
        el('section', {}, el('h3', {}, '基本資料'), el('dl', {},
          row('暱稱', profile.name || '寶寶'),
          row('出生日期', profile.birthDate),
          row('性別', sex),
          row('出生週數', profile.gaWeeks ? `${profile.gaWeeks} 週` : null),
          row('目前', data.ageText || null))),
        el('section', {}, el('h3', {}, '最近一次量測'), el('dl', {}, ...growthRows)),
        el('section', {}, el('h3', {}, `最近 ${a.days} 天平均每天`), el('dl', {},
          row('餵食', `${a.feeds} 次`),
          row('濕尿布', `${a.wet} 片`),
          row('大便', `${a.dirty} 次`),
          row('最近一次大便顏色', data.stool ? `${data.stool.label}（${data.stool.date}）` : null))),
        data.supplements.length
          ? el('section', {}, el('h3', {}, `最近 ${a.days} 天的營養品`), el('dl', {},
            ...data.supplements.map((s) => row(s.label, `${s.days} 天有吃${s.amount ? `（${s.amount}）` : ''}`))))
          : null,
      ),
      el('p', { class: 'bc-note-print' }, data.note ? `備註：${data.note}` : ''),
      noteForm,
      el('p', { class: 'note' }, `整理於 ${data.printedAt}。資料來自這台裝置上的紀錄，僅供就診時參考，評估請以醫護人員判斷為準。`),
    );
  }
}
