// View：存成圖片／PDF、匯出、匯入、清除按鈕，以及提示訊息
import { el } from '../../utils/dom.js';

export class BackupView {
  /**
   * @param els { imageBtn, pdfBtn, exportBtn, importFile, clearBtn, toast }
   * @param {{ onImage(): Promise, onPdf(): Promise, onExport(), onImport(text), onClear() }} handlers
   */
  constructor(els, handlers) {
    this.els = els;
    this.#bindBusy(els.imageBtn, () => handlers.onImage());
    this.#bindBusy(els.pdfBtn, () => handlers.onPdf());
    els.exportBtn.addEventListener('click', () => handlers.onExport());
    els.clearBtn.addEventListener('click', () => handlers.onClear());
    els.importFile.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (file) handlers.onImport(await file.text());
    });
  }

  /** 產生檔案需要一點時間：期間停用按鈕並顯示「產生中…」 */
  #bindBusy(button, task) {
    const label = button.textContent;
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = '產生中…';
      try {
        await task();
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  /** @param {Blob} blob */
  download(blob, filename) {
    const a = el('a', { href: URL.createObjectURL(blob), download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  confirm(message) {
    return window.confirm(message);
  }

  toast(message, isError = false) {
    const t = this.els.toast;
    t.textContent = message;
    t.className = `toast${isError ? ' err' : ''}`;
    t.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (t.hidden = true), 2400);
  }
}
