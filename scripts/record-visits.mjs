// 每天把瀏覽人次記一筆到 docs/visits.csv，由每日排程的 check-sources.mjs 呼叫。
// 網頁只在臺灣時間 8:00–24:00 計數，所以排程早上跑時，記的是前一天的完整人次。
// 單獨執行：node scripts/record-visits.mjs
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { VISIT_COUNTER } from '../src/data/siteConfig.js';
import { VisitModel } from '../src/models/visitModel.js';

const CSV = new URL('../docs/visits.csv', import.meta.url);
const BOM = '\uFEFF'; // 沒有它，Excel 打開中文會變亂碼
const HEADER = '日期,當日人次,累計人次';

/** 這次該記在哪一天：8:00 前算前一天，之後算當天（隔天早上會改寫成完整人次） */
export function countingDate(now) {
  return VisitModel.taipeiDate(new Date(now.getTime() - VisitModel.START_HOUR * 60 * 60 * 1000));
}

/**
 * 加上一筆；同一天重跑時改寫那筆。
 * 當日人次＝累計減去前一筆的累計，中間有漏記時會包含漏掉的天數；累計變少代表計數器重新開始，就直接用累計。
 */
export function addRow(csv, date, total) {
  const rows = csv.replace(BOM, '').split(/\r?\n/).slice(1).filter((line) => line && !line.startsWith(`${date},`));
  const last = Number(rows.at(-1)?.split(',')[2] ?? 0);
  rows.push(`${date},${total >= last ? total - last : total},${total}`);
  return `${BOM}${[HEADER, ...rows].join('\n')}\n`;
}

async function fetchTotal({ api, name }) {
  const res = await fetch(`${api}/get/${name}`, { signal: AbortSignal.timeout(30_000) });
  if (res.status === 404) throw new Error('還沒有人瀏覽');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { value } = await res.json();
  if (!Number.isInteger(value)) throw new Error('回應裡沒有人次');
  return value;
}

/** 讀不到人次時只印出原因，不影響資料來源的檢查 */
export async function recordVisits({ counter = VISIT_COUNTER, file = CSV, now = new Date() } = {}) {
  if (!counter) return;
  try {
    const total = await fetchTotal(counter);
    const date = countingDate(now);
    const old = await readFile(file, 'utf8').catch((err) => {
      if (err.code === 'ENOENT') return '';
      throw err;
    });
    await mkdir(new URL('./', file), { recursive: true });
    await writeFile(file, addRow(old, date, total));
    // 排程的「提交結果」只會加入它列出的檔案，所以在 GitHub Actions 裡由這裡先 git add，讓 CSV 一起提交
    if (process.env.GITHUB_ACTIONS) execFileSync('git', ['add', fileURLToPath(file)], { cwd: fileURLToPath(new URL('./', file)) });
    console.log(`瀏覽人次：${date} 累計 ${total}`);
  } catch (err) {
    console.log(`瀏覽人次：這次沒有記到（${err.cause?.code ?? err.message}）`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await recordVisits();
