// 每個頁面上方與下方的跑馬燈：上方「有問題請撥 119」與諮詢專線、下方衛教資訊。
// 用 CSS 動畫捲動（不用已淘汰的 <marquee>）；系統設定「減少動態效果」時改成靜止顯示第一則。
import { el } from '../../utils/dom.js';
import { TOP, BOTTOM } from '../../data/tickerItems.js';
import './infoTicker.css';

const REPEAT = 2; // 一組文字重複幾次，要夠寬才能填滿大螢幕

function ticker({ label, items }, position) {
  const group = () => el('div', { class: 'ticker-group' },
    ...Array.from({ length: REPEAT }, () => items).flat().map((t) => el('span', {}, t)));
  return el('div', { class: `ticker ticker-${position}`, role: 'note', 'aria-label': `${label}：${items.join('；')}` },
    el('strong', { class: 'ticker-label', 'aria-hidden': 'true' }, label),
    el('div', { class: 'ticker-window', 'aria-hidden': 'true' },
      // 兩組一模一樣的文字接在一起，捲到一半時剛好無縫接回開頭；螢幕閱讀器只念 aria-label 一次
      el('div', { class: 'ticker-track', style: { '--dur': `${items.length * 9}s` } }, group(), group())));
}

export function mountTickers() {
  document.body.prepend(ticker(TOP, 'top'));
  document.body.append(ticker(BOTTOM, 'bottom'));
  document.body.classList.add('has-ticker');
}
