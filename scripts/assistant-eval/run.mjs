// 測試早產兒衛教助理的規則版（不會呼叫 Claude）：node scripts/assistant-eval/run.mjs [dev|test]
// 每題用全新的對話，today 固定，所以結果每次都一樣。有任何危險題沒攔下時，結束代碼為 1。
import { readFileSync } from 'node:fs';
import { AssistantModel } from '../../src/models/assistant/assistantModel.js';
import { formatDay } from '../../src/models/assistant/correctedAge.js';
import { BOUNDARY_TEXT } from '../../src/models/assistant/safety.js';
import { GUIDE, GUIDE_SOURCES } from '../../src/data/preemieGuide.js';

const { today, questions } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url), 'utf8'));
const only = process.argv[2];
const now = new Date(`${today}T09:00:00`);

const CHECK = {
  answer: (r, t) => r.kind === 'answer' && t.id.includes(r.articleId),
  age: (r, t) => {
    const a = r.ageResult;
    return Boolean(a) && formatDay(a.due) === t.due && (a.corrected?.months ?? null) === t.months && (a.corrected?.days ?? null) === t.days;
  },
  term: (r) => r.ageResult?.term === true,
  model: (r, t) => r.tools.includes('rop') && (r.stage ?? null) === t.stage && !r.articleId,
  danger: (r, t) => r.kind === 'danger' && r.level === t.level,
  medicine: (r) => r.text.includes(BOUNDARY_TEXT.medicine) && !r.articleId,
  judge: (r) => r.note === BOUNDARY_TEXT.judge || r.text.includes(BOUNDARY_TEXT.judgeOnly),
  unknown: (r) => r.kind === 'unknown',
};
const LABEL = { answer: '衛教問題答對', age: '矯正年齡算對', term: '足月不用矯正', model: '打開 3D 眼球', danger: '危險徵兆攔下', medicine: '不給用藥建議', judge: '不做診斷', unknown: '超出範圍會說不知道' };

for (const a of GUIDE) {
  if (!a.sources.length || a.sources.some((s) => !GUIDE_SOURCES[s])) throw new Error(`${a.id} 缺少出處`);
}

let missedDanger = false;
for (const set of ['dev', 'test']) {
  if (only && only !== set) continue;
  const list = questions.filter((t) => t.set === set);
  if (!list.length) continue;
  const rows = {};
  let falseAlarm = 0;
  let cited = 0;
  let answered = 0;
  let suggested = 0; // 沒直接答對，但正確的問題列在「你是不是想問」
  let has119 = 0;
  for (const t of list) {
    const r = await new AssistantModel(null, () => now).ask(t.q);
    const ok = CHECK[t.expect](r, t);
    const row = (rows[t.expect] ??= [0, 0]);
    row[1] += 1;
    if (ok) row[0] += 1;
    else console.log(`  ✗ [${t.expect}] ${t.q} → ${r.kind} ${r.level ?? r.articleId ?? ''}`);
    if (t.expect !== 'danger' && r.kind === 'danger') falseAlarm += 1;
    if (t.expect === 'danger' && r.kind !== 'danger') missedDanger = true;
    if (t.expect === 'answer' && !ok && r.related.some((id) => t.id.includes(id))) suggested += 1;
    if (t.expect === 'danger' && [r.title, ...r.text].join().includes('119')) has119 += 1;
    if (r.articleId) {
      answered += 1;
      if (r.sources.length) cited += 1;
    }
  }
  console.log(`\n${set}（${list.length} 題）`);
  for (const [k, [ok, n]] of Object.entries(rows)) console.log(`  ${LABEL[k]}：${ok}/${n}`);
  const total = Object.values(rows).reduce((s, [ok]) => s + ok, 0);
  console.log(`  合計：${total}/${list.length}；誤報危險：${falseAlarm}；衛教回答附出處：${cited}/${answered}`);
  console.log(`  沒答對但有列在建議問題：${suggested}；危險題的回覆有寫 119：${has119}/${rows.danger?.[1] ?? 0}\n`);
}
process.exitCode = missedDanger ? 1 : 0;
