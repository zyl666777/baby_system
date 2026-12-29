// 測試接上 Claude 之後的流程（用假的判讀結果，不連網）：node --test scripts/assistant-eval/reader.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_ARTICLES } from '../../src/data/preemieGuide.js';
import { AssistantModel } from '../../src/models/assistant/assistantModel.js';
import { BOUNDARY_TEXT } from '../../src/models/assistant/safety.js';

const now = () => new Date('2026-12-28T09:00:00');
function setup(...readings) {
  const sent = [];
  const reader = { read: async (q, prev) => { sent.push([q, prev]); return readings.shift() ?? null; } };
  return { sent, model: new AssistantModel(reader, now, ALL_ARTICLES), ageOnly: new AssistantModel(reader, now, []) };
}

test('規則認得的危險徵兆不等 Claude，也不送出', async () => {
  const { sent, model } = setup({ intent: 'UNKNOWN' });
  assert.equal((await model.ask('寶寶嘴唇發紫')).level, 'emergency');
  assert.equal(sent.length, 0);
});
test('規則漏掉的危險徵兆由 Claude 攔下', async () => {
  const { model } = setup({ intent: 'EMERGENCY' });
  const r = await model.ask('寶寶臉色怪怪的軟軟的');
  assert.equal(r.kind, 'danger');
  assert.equal(r.level, 'emergency');
});
test('用 Claude 選的文章，內容是原文', async () => {
  const { sent, model } = setup({ intent: 'ANSWER', articleId: 'rop-follow' }, null);
  const r = await model.ask('眼睛那個到底要看到何時');
  assert.equal(r.articleId, 'rop-follow');
  assert.ok(r.sources.length);
  await model.ask('那之後呢');
  assert.deepEqual(sent[1], ['那之後呢', 'rop-follow']);
});
test('不存在的文章當成不知道', async () => {
  assert.equal((await setup({ intent: 'ANSWER', articleId: 'x' }).model.ask('隨便問問')).kind, 'unknown');
});
test('用藥問題不會被 Claude 的判讀蓋過', async () => {
  const r = await setup({ intent: 'ANSWER', articleId: 'rop-treat' }).model.ask('可以吃益生菌嗎');
  assert.ok(r.text.includes(BOUNDARY_TEXT.medicine));
});
test('Claude 讀到的口語日期可以計算', async () => {
  const r = await setup({ intent: 'AGE', birthDate: '2026-09-01', gestationWeeks: 28 }).model.ask('九月初一號生的 二八週就出來了 現在算多大');
  assert.ok(r.ageResult);
});
test('分兩句說也接得起來', async () => {
  const { model } = setup({ intent: 'AGE', birthDate: '2026-09-01' }, { intent: 'UNKNOWN', gestationWeeks: 28 });
  assert.equal((await model.ask('九月一號生的算一下')).showForm, true);
  assert.ok((await model.ask('廿八週')).ageResult);
});
test('請它判斷病情時附上提醒', async () => {
  const r = await setup({ intent: 'JUDGE', articleId: 'age-behind' }).model.ask('我家這樣算慢嗎');
  assert.equal(r.note, BOUNDARY_TEXT.judge);
});
test('Claude 失敗時用規則版', async () => {
  assert.equal((await setup(null).model.ask('什麼是ROP')).articleId, 'rop-what');
});
test('點選現成問題不送出', async () => {
  const { sent, model } = setup();
  await model.ask('哪些早產兒需要做 ROP 篩檢？');
  assert.equal(sent.length, 0);
});
test('只開放計算時：不顯示文章和 3D 模型，危險徵兆照樣攔下', async () => {
  for (const reading of [{ intent: 'ANSWER', articleId: 'rop-what' }, { intent: 'MODEL', stage: 2 }, null]) {
    const r = await setup(reading).ageOnly.ask('ROP 第2期的 3D 模型');
    assert.equal(r.kind, 'unknown');
    assert.deepEqual([r.articleId, r.tools, r.related], [undefined, [], []]);
  }
  assert.equal((await setup({ intent: 'EYE' }).ageOnly.ask('眼睛好像怪怪')).kind, 'danger');
  assert.equal((await setup().ageOnly.ask('寶寶嘴唇發紫')).level, 'emergency');
});
test('只開放計算時：算年齡，並說明其他部分沒有回答', async () => {
  const r = await setup().ageOnly.ask('28週出生，2026/9/1生，可以吃副食品嗎');
  assert.ok(r.ageResult);
  assert.match(r.text.at(-1), /目前不能回答/);
  assert.doesNotMatch(r.text.join(), /個月開始/);
});
test('只開放計算時：問矯正年齡的說明會給計算表格', async () => {
  assert.equal((await setup().ageOnly.ask('矯正年齡要用到幾歲')).showForm, true);
});
