// View：把寶寶紀錄畫成一份報告，輸出成一張長圖（PNG）或 A4 PDF。
// 全部在瀏覽器裡用 canvas 畫，資料不會離開這台裝置。
import { jpegsToPdf } from '../../utils/pdf.js';

const PAGE = { w: 794, h: 1123, margin: 48 }; // A4，96 dpi
const SCALE = 2; // 輸出解析度
const MAX_PIXELS = 16_000_000; // 手機瀏覽器的 canvas 面積上限
const FONT = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', system-ui, sans-serif";
const COLOR = { text: '#2d2a26', muted: '#6b645c', line: '#ddd5cb', brand: '#2f7d74', soft: '#e3f2ef' };
const INNER = PAGE.w - PAGE.margin * 2;

export class ReportView {
  #measure = document.createElement('canvas').getContext('2d');

  /**
   * @param data {
   *   title, subtitle, note, printedAt,
   *   facts: [label, value][],
   *   tables: { title, head: string[], rows: string[][], empty: string }[],
   *   days: { label, text }[] }
   * @returns {Promise<Blob>}
   */
  toPng(data) {
    const blocks = this.#layout(data);
    const height = blocks.reduce((s, b) => s + b.h, 0) + PAGE.margin * 2;
    return ReportView.#toBlob(this.#paint(blocks, height), 'image/png');
  }

  /** @returns {Promise<Blob>} */
  async toPdf(data) {
    const pages = [];
    for (const blocks of this.#paginate(this.#layout(data))) {
      const canvas = this.#paint(blocks, PAGE.h);
      const blob = await ReportView.#toBlob(canvas, 'image/jpeg', 0.92);
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
    }
    return jpegsToPdf(pages, data.title);
  }

  static #toBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('無法產生圖片'))), type, quality);
    });
  }

  // ---------- 排版：把內容切成一塊一塊，之後才能分頁 ----------
  #layout(data) {
    const blocks = [];
    const add = (h, draw, keepNext = false) => blocks.push({ h, draw, keepNext });
    const heading = (text) => add(48, (c, y) => {
      this.#text(c, text, PAGE.margin, y + 36, { size: 17, bold: true, color: COLOR.brand });
    }, true);
    const paragraph = (text, opt = {}) => {
      for (const line of this.#wrap(text, INNER - (opt.indent ?? 0), opt.size ?? 14, opt.bold)) {
        add((opt.size ?? 14) * 1.65, (c, y) => this.#text(c, line, PAGE.margin + (opt.indent ?? 0), y + (opt.size ?? 14) * 1.2, opt));
      }
    };

    add(42, (c, y) => this.#text(c, data.title, PAGE.margin, y + 28, { size: 26, bold: true }), true);
    if (data.subtitle) paragraph(data.subtitle, { color: COLOR.muted });

    heading('基本資料');
    for (const [label, value] of data.facts) this.#row(add, [label, value], [150, INNER - 150]);

    for (const t of data.tables) {
      heading(t.title);
      if (!t.rows.length) { paragraph(t.empty, { color: COLOR.muted }); continue; }
      const widths = t.head.map(() => INNER / t.head.length);
      this.#row(add, t.head, widths, true);
      for (const row of t.rows) this.#row(add, row, widths);
    }

    if (data.days.length) {
      heading('每天的詳細紀錄');
      for (const d of data.days) {
        add(28, (c, y) => this.#text(c, d.label, PAGE.margin, y + 20, { size: 14, bold: true }), true);
        paragraph(d.text);
      }
    }
    if (data.note) {
      heading('備註');
      for (const line of data.note.split('\n')) paragraph(line || ' ');
    }
    add(16, () => {});
    paragraph(`整理於 ${data.printedAt}。資料來自這台裝置上的紀錄，僅供就診時參考，評估請以醫護人員判斷為準。`, { size: 12, color: COLOR.muted });
    return blocks;
  }

  #row(add, cells, widths, isHead = false) {
    const wrapped = cells.map((text, i) => this.#wrap(text, widths[i] - 16, 14, isHead));
    const h = Math.max(...wrapped.map((l) => l.length)) * 22 + 10;
    add(h, (c, y) => {
      if (isHead) {
        c.fillStyle = COLOR.soft;
        c.fillRect(PAGE.margin, y, INNER, h);
      }
      let x = PAGE.margin;
      wrapped.forEach((lines, i) => {
        lines.forEach((line, n) => this.#text(c, line, x + 8, y + 21 + n * 22, { bold: isHead, color: !isHead && cells.length === 2 && i === 0 ? COLOR.muted : COLOR.text }));
        x += widths[i];
      });
      c.fillStyle = COLOR.line;
      c.fillRect(PAGE.margin, y + h - 1, INNER, 1);
    }, isHead);
  }

  /** 依寬度斷行；中文逐字斷，數字和英文盡量不拆開 */
  #wrap(text, width, size, bold = false) {
    const m = this.#measure;
    m.font = ReportView.#font(size, bold);
    const lines = [];
    let line = '';
    for (const token of String(text).match(/[\w.:/%-]+|[\s\S]/gu) ?? ['']) {
      const parts = m.measureText(token).width > width ? [...token] : [token];
      for (const part of parts) {
        if (line && !/[，、。；：）」]/.test(part) && m.measureText(line + part).width > width) {
          lines.push(line);
          line = part.trimStart();
        } else line += part;
      }
    }
    return [...lines, line];
  }

  /** 分成 A4 頁；標題和表頭不會單獨留在頁尾 */
  #paginate(blocks) {
    const room = PAGE.h - PAGE.margin * 2;
    const pages = [[]];
    let used = 0;
    for (let i = 0; i < blocks.length;) {
      let end = i;
      while (blocks[end].keepNext && end < blocks.length - 1) end += 1;
      const group = blocks.slice(i, end + 1);
      const h = group.reduce((s, b) => s + b.h, 0);
      if (used && used + h > room) {
        pages.push([]);
        used = 0;
      }
      pages.at(-1).push(...group);
      used += h;
      i = end + 1;
    }
    return pages;
  }

  // ---------- 畫圖 ----------
  static #font(size, bold) {
    return `${bold ? 700 : 400} ${size}px ${FONT}`;
  }

  #text(c, text, x, y, { size = 14, bold = false, color = COLOR.text } = {}) {
    c.font = ReportView.#font(size, bold);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  #paint(blocks, height) {
    const scale = Math.min(SCALE, Math.sqrt(MAX_PIXELS / (PAGE.w * height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(PAGE.w * scale);
    canvas.height = Math.floor(height * scale);
    const c = canvas.getContext('2d');
    c.scale(scale, scale);
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, PAGE.w, height);
    let y = PAGE.margin;
    for (const b of blocks) {
      b.draw(c, y);
      y += b.h;
    }
    return canvas;
  }
}
