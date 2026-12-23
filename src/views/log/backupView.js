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

  /** @param {() => void} [onUndo] 有給就附上「復原」按鈕，並顯示久一點 */
  toast(message, isError = false, onUndo = null) {
    const t = this.els.toast;
    t.replaceChildren(message);
    if (onUndo) t.append(el('button', { type: 'button', onclick: onUndo }, '復原'));
    t.className = `toast${isError ? ' err' : ''}`;
    t.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (t.hidden = true), onUndo ? 8000 : 2400);
  }

  hideToast() {
    this.els.toast.hidden = true;
  }
}
