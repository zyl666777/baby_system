// 把 src/data/preemieGuide.js 匯出成後端用的 JSON：node scripts/export-assistant-guide.mjs [--check]
// 只匯出目前開放的主題（ACTIVE_TOPICS），所以全部停用時是空的。改了衛教內容或開放的主題就要重跑；--check 只檢查兩邊是否一致，不一致時結束代碼為 1。
import { readFileSync, writeFileSync } from 'node:fs';
import { GUIDE } from '../src/data/preemieGuide.js';

const target = new URL('../baby-symptom/baby-symptom-api/src/main/resources/assistant/articles.json', import.meta.url);
const json = `${JSON.stringify(GUIDE.map(({ id, title, text }) => ({ id, title, text: text.join('\n') })), null, 2)}\n`;

if (process.argv.includes('--check')) {
  const same = readFileSync(target, 'utf8').replaceAll('\r\n', '\n') === json;
  console.log(same ? '後端的衛教資料是最新的' : '後端的衛教資料過期了，請執行 node scripts/export-assistant-guide.mjs');
  process.exitCode = same ? 0 : 1;
} else {
  writeFileSync(target, json);
  console.log(`已匯出 ${GUIDE.length} 題`);
}
