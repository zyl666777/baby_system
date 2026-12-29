// Controller：ROP 眼球頁。管分期與開關的狀態，交給 EyeView 畫、右側卡片顯示說明。
import { el, $ } from '../utils/dom.js';
import { STAGES, ORA_ANGLE, PLUS_TEXT, WHY, NOT_SHOWN } from '../data/ropStages.js';
import { EyeView } from '../views/rop/eyeView.js';

export class RopController {
  stage = 3;
  plus = false;
  mark = true;

  start() {
    // rop.html?stage=2 直接打開第 2 期（早產兒衛教助理會用到）；沒寫或寫錯就照預設
    const wanted = new URLSearchParams(window.location.search).get('stage');
    if (/^\d$/.test(wanted ?? '') && STAGES[wanted]) this.stage = Number(wanted);
    this.view = new EyeView({ viewport: $('#eyeViewport'), labels: $('#eyeLabels'), lines: $('#eyeLines') });
    this.#renderStageButtons();
    $('#ropPlus').addEventListener('change', (e) => { this.plus = e.target.checked; this.#update(); });
    $('#ropMark').addEventListener('change', (e) => { this.mark = e.target.checked; this.#update(); });
    $('#ropLabels').addEventListener('change', (e) => this.view.setShowLabels(e.target.checked));
    const spin = $('#ropSpin');
    spin.addEventListener('click', () => {
      const on = spin.getAttribute('aria-pressed') !== 'true';
      spin.setAttribute('aria-pressed', String(on));
      this.view.setAutoRotate(on);
    });
    $('#ropReset').addEventListener('click', () => this.view.resetView());
    $('#ropNotShown').textContent = NOT_SHOWN;
    this.#update();
  }

  #renderStageButtons() {
    const box = $('#ropStages');
    box.replaceChildren(...STAGES.map((s, i) => el('button', {
      type: 'button', 'aria-pressed': String(i === this.stage),
      onclick: () => {
        this.stage = i;
        [...box.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
        this.#update();
      },
    }, s.key)));
  }

  #update() {
    const s = STAGES[this.stage];
    this.view.update({ stage: this.stage, aMax: s.aMax, plus: this.plus, mark: this.mark });
    const pct = Math.round((s.aMax / ORA_ANGLE) * 100);
    $('#ropInfo').replaceChildren(...[
      el('span', { class: 'rop-tag' }, s.tag),
      el('h2', {}, s.name),
      el('p', {}, s.text),
      this.plus ? el('p', {}, el('strong', {}, 'Plus 病變：'), PLUS_TEXT) : null,
      this.stage && this.mark ? el('p', { class: 'small muted' }, el('span', { class: 'rop-key ring' }), WHY.ring) : null,
      this.stage ? el('p', { class: 'small muted' }, this.mark ? el('span', { class: 'rop-key zone' }) : null, WHY.zone) : null,
    ].filter(Boolean));
    $('#ropReach').replaceChildren(...[el('span', { style: { width: `${pct}%` } }), this.stage ? el('i') : null].filter(Boolean));
    $('#ropReachText').textContent = this.stage
      ? `約 ${pct}% 的路程有血管，外圍那一圈沒有血管，白線就是分界的位置。`
      : '血管已經長到最周邊，沒有無血管區。';
  }
}
