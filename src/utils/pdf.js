// 把 JPEG 圖片包成 PDF，每張圖一頁 A4。只用到 PDF 格式最基本的部分，不需要額外套件。

const A4 = { w: 595.28, h: 841.89 };

/** PDF 的文字欄位：用 UTF-16BE 十六進位才能放中文 */
const hexText = (s) => `<FEFF${[...Array(s.length).keys()].map((i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;

/**
 * @param {{ jpeg: Uint8Array, width: number, height: number }[]} pages 每頁一張和 A4 同比例的圖
 * @param {string} title
 * @returns {Blob}
 */
export function jpegsToPdf(pages, title) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let size = 0;
  const write = (data) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    chunks.push(bytes);
    size += bytes.length;
  };
  const object = (id, ...parts) => {
    offsets[id] = size;
    write(`${id} 0 obj\n`);
    parts.forEach(write);
    write('\nendobj\n');
  };

  // 物件編號：1 目錄、2 頁面清單、3 文件資訊，之後每頁三個（頁面、內容、圖片）
  const first = (i) => 4 + i * 3;
  write('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first(i)} 0 R`).join(' ')}] >>`);
  object(3, `<< /Title ${hexText(title)} >>`);
  pages.forEach((p, i) => {
    const id = first(i);
    const content = `q ${A4.w} 0 0 ${A4.h} 0 0 cm /Im0 Do Q`;
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    object(id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`,
      p.jpeg, '\nendstream');
  });

  const xref = size;
  const count = offsets.length;
  write(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) write(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
