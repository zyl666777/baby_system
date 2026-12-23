// 每日檢查參考來源有沒有變動。
//   給訪客看的：public/data/updates.json，只有檢查時間和新增的資料來源
//   給維護者看的：連不上、內容有變動，寫在 GitHub Actions 的執行摘要和 scripts/source-state.json，不會出現在網頁上
// 用法：node scripts/check-sources.mjs
//
// 只負責「發現變動」，不會自動改寫衛教內容；內容要不要跟著改，由人看過再決定。
// 新增來源：在 scripts/sources.json 加一筆，下次執行就會寫進更新紀錄。
//   type  html：比對網頁文字；pdf：比對檔案內容；link：只確認連得到（適合不會再改的論文）
//   expect 頁面裡一定會有的字，用來分辨真正的內容和錯誤頁、驗證頁
//   until  只比對這一行之前的文字，用來略過文末每次都不同的推薦文章（要和頁面上的整行文字相同）
import { createHash } from 'node:crypto';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const LOG_LIMIT = 20;
const FAILS_BEFORE_NOTICE = 3; // 連續幾次連不上才提醒維護者，避免對方網站短暫維護就誤報
const TIMEOUT_MS = 30_000;
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; source-check/1.0)',
  'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
};

const sha = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** 取出網頁文字，拿掉每天都會變的瀏覽人次、日期列等雜訊 */
export function pageText(html) {
  const NOISE = /瀏覽|點閱|點擊|人次|人氣|更新時間|更新日期|目前時間|今日|copyright|©/i;
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|svg|nav|header|footer)\b[\s\S]*?<\/\1>/gi, '\n')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;|&#160;/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && !NOISE.test(line) && !/^[\d\s,.:/-]+$/.test(line))
    .join('\n');
}

/** 抓一個來源，回傳內容指紋；連不上或內容不對時丟出 Error */
async function fingerprint(source) {
  const res = await fetch(source.url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  if (source.type === 'pdf') {
    if (!body.subarray(0, 1024).includes('%PDF')) throw new Error('拿到的不是 PDF');
    return sha(body);
  }
  const html = body.toString('utf8');
  if (source.expect && !html.toLowerCase().includes(source.expect.toLowerCase())) throw new Error(`頁面裡找不到「${source.expect}」`);
  if (source.type === 'link') return 'reachable';
  const lines = pageText(html).split('\n');
  if (!source.until) return sha(lines.join('\n'));
  const end = lines.indexOf(source.until);
  if (end < 1) throw new Error(`頁面裡找不到結尾標記「${source.until}」`);
  return sha(lines.slice(0, end).join('\n'));
}

async function fingerprintWithRetry(source, retryMs) {
  try {
    return await fingerprint(source);
  } catch {
    await wait(retryMs);
    return fingerprint(source);
  }
}

/**
 * @param {{ sources: object[], state: object, updates: object, now?: Date, retryMs?: number, gapMs?: number }} input
 * @returns {Promise<{ state: object, updates: object, results: object[], notices: string[] }>} notices 只給維護者看，不可寫進 updates
 */
export async function run({ sources, state, updates, now = new Date(), retryMs = 5000, gapMs = 1000 }) {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(now);
  const firstRun = Object.keys(state).length === 0; // 第一次只建立基準，不把既有來源都寫成「新增」
  const next = {};
  const entries = []; // 會公開在網頁上
  const notices = [];
  const results = [];

  for (const source of sources) {
    const old = state[source.id];
    const entry = { hash: old?.hash ?? null, fails: old?.fails ?? 0, changedAt: old?.changedAt ?? null };
    if (!old && !firstRun) entries.push({ date, text: `新增資料來源：${source.title}（${source.publisher}）` });
    try {
      const hash = await fingerprintWithRetry(source, retryMs);
      const changed = Boolean(entry.hash) && entry.hash !== hash;
      if (changed) {
        entry.changedAt = date;
        notices.push(`來源內容有變動，請確認網站內容要不要跟著改：${source.title}（${source.publisher}）${source.url}`);
      }
      entry.hash = hash;
      entry.fails = 0;
      results.push({ id: source.id, result: changed ? 'changed' : 'ok' });
    } catch (err) {
      entry.fails += 1;
      if (entry.fails >= FAILS_BEFORE_NOTICE) notices.push(`來源連續 ${entry.fails} 次連不上，請用瀏覽器開開看（有些網站只擋國外的自動檢查）：${source.title}（${source.publisher}）${source.url}`);
      results.push({ id: source.id, result: 'failed', reason: err.cause?.code ?? err.message });
    }
    next[source.id] = entry;
    await wait(gapMs);
  }

  if (results.every((r) => r.result === 'failed')) throw new Error('全部來源都連不上，這次不更新檢查時間');

  return {
    state: next,
    results,
    notices,
    updates: {
      checkedAt: now.toISOString(),
      log: [...entries, ...(updates.log ?? [])].slice(0, LOG_LIMIT),
    },
  };
}

const readJson = async (url, fallback) => {
  try {
    return JSON.parse(await readFile(url, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw err;
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = {
    sources: new URL('./sources.json', import.meta.url),
    state: new URL('./source-state.json', import.meta.url),
    updates: new URL('../public/data/updates.json', import.meta.url),
  };
  const out = await run({
    sources: await readJson(files.sources),
    state: await readJson(files.state, {}),
    updates: await readJson(files.updates, { log: [] }),
  });
  await writeFile(files.state, JSON.stringify(out.state, null, 2) + '\n');
  await writeFile(files.updates, JSON.stringify(out.updates, null, 2) + '\n');
  for (const r of out.results) console.log(`${r.result.padEnd(8)}${r.id}${r.reason ? `：${r.reason}` : ''}`);
  const summary = `連得到 ${out.results.filter((r) => r.result !== 'failed').length}／${out.results.length} 個來源`;
  console.log(summary);
  for (const text of out.notices) console.log(process.env.GITHUB_ACTIONS ? `::warning::${text}` : `注意：${text}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, [`### ${summary}`, '', ...out.notices.map((text) => `- ${text}`), ''].join('\n'));
  }
}
