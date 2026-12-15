// 管理表單。所有文字一律用 textContent 放進畫面，不用 innerHTML，避免資料庫裡的內容被當成程式執行（XSS）。

const SEVERITY = { EMERGENCY: '立即急診', SOON: '盡快就醫', HOME: '居家觀察', FOLLOW: '定期追蹤' };
const CATEGORY = { GENERAL: '一般', PREEMIE: '早產兒' };
const STATUS = { DRAFT: '草稿', PUBLISHED: '已發布', ARCHIVED: '已下架' };
const ACTION = {
  CREATE: '新增', UPDATE: '修改', STATUS: '改狀態', DELETE: '刪除',
  LOGIN_OK: '登入成功', LOGIN_FAIL: '登入失敗', FEEDBACK: '處理回報', KNOWLEDGE: '衛教知識',
};
const FB_STATUS = { NEW: '待處理', IN_PROGRESS: '處理中', RESOLVED: '已修正', REJECTED: '不採納' };
const FB_CATEGORY = { WRONG: '內容錯誤', OUTDATED: '資料過期', LINK: '連結失效', OTHER: '其他' };
const FB_PAGE = { SYMPTOM: '症狀頁', RESOURCE: '育兒資源頁', OTHER: '其他' };
const KN_ROLE = { PARENT: '家長投稿', MEDICAL: '醫護投稿', ADMIN: '管理員新增' };
const AI_SPAM = { NORMAL: '正常', SPAM: '疑似垃圾', MALICIOUS: '疑似惡意' };
const AI_CATEGORY = { WRONG: '內容錯誤', OUTDATED: '資料過期', LINK: '連結失效', KNOWLEDGE: '新衛教知識', OTHER: '其他' };

// ---------- 分類模型的判斷（只供排序參考，不會自動處理） ----------
const isSuspect = (x) => Boolean(x.ai && x.ai.spamLabel !== 'NORMAL');

/** 可疑的排到最後，其餘維持原本順序 */
function suspectLast(rows) {
  return [...rows.filter((x) => !isSuspect(x)), ...rows.filter(isSuspect)];
}

function aiBadge(ai) {
  if (!ai) return '';
  const text = ai.spamLabel === 'NORMAL'
    ? `AI：${AI_CATEGORY[ai.category] ?? ai.category}`
    : `AI：${AI_SPAM[ai.spamLabel] ?? ai.spamLabel} ${Math.round(ai.spamScore * 100)}%`;
  return el('span', { class: `badge ai ai-${ai.spamLabel}`, title: `模型 ${ai.model}，僅供參考` }, text);
}

async function loadClassifierStatus() {
  try {
    const s = await api('/api/admin/classifier');
    const text = s.ready ? `分類模型：${s.model}（只排序，不自動處理）` : '分類模型：未載入';
    document.querySelectorAll('.ai-status').forEach((n) => (n.textContent = text));
  } catch { /* 狀態讀不到不影響其他功能 */ }
}

const $ = (sel) => document.querySelector(sel);
const form = $('#form');

const state = { session: null, parts: [], symptoms: [], editingId: null, version: null };

// ---------- 小工具 ----------
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k.includes('-')) node.setAttribute(k, v);
    else node[k] = v;
  }
  for (const c of children) node.append(c ?? '');
  return node;
}

function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('zh-TW', { hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

let toastTimer;
function toast(msg, kind = 'ok') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast ${kind}`;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3200);
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && state.session) headers[state.session.csrfHeader] = state.session.csrfToken;
  const res = await fetch(path, {
    method, headers, credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) {
    location.href = '/login';
    throw new Error('需要重新登入');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || (res.status === 403 ? '沒有權限，或登入已逾時，請重新整理頁面' : `錯誤 ${res.status}`));
    err.status = res.status;
    err.errors = data.errors || {};
    throw err;
  }
  return data;
}

// ---------- 列表 ----------
function badge(text, cls) {
  return el('span', { class: `badge ${cls}` }, text);
}

function renderList() {
  const q = $('#search').value.trim().toLowerCase();
  const fs = $('#filterStatus').value;
  const fv = $('#filterSeverity').value;
  const fc = $('#filterCategory').value;
  const rows = state.symptoms.filter((s) =>
    (!q || s.name.toLowerCase().includes(q) || s.code.includes(q)) &&
    (!fs || s.status === fs) && (!fv || s.severity === fv) && (!fc || s.category === fc));

  const tbody = $('#rows');
  tbody.replaceChildren(...rows.map((s) =>
    el('tr', {
      class: s.id === state.editingId ? 'active' : '',
      tabIndex: 0,
      onclick: () => edit(s.id),
      onkeydown: (e) => { if (e.key === 'Enter') edit(s.id); },
    },
      el('td', {}, el('div', { class: 'name' }, s.name), el('div', { class: 'code' }, s.code)),
      el('td', {}, badge(CATEGORY[s.category], `cat-${s.category}`)),
      el('td', {}, badge(SEVERITY[s.severity], `sev-${s.severity}`)),
      el('td', {}, badge(STATUS[s.status], `st-${s.status}`)),
      el('td', { class: 'small muted' }, fmtTime(s.updatedAt), el('br'), s.updatedBy),
    )));
  $('#listEmpty').hidden = rows.length > 0;
}

async function loadList() {
  state.symptoms = await api('/api/admin/symptoms');
  renderList();
}

// ---------- 表單 ----------
function renderPartChecks() {
  $('#partChecks').replaceChildren(...state.parts.map((p) =>
    el('label', { class: 'check' },
      el('input', { type: 'checkbox', name: 'parts', value: p.code }),
      el('span', {}, p.name))));
}

function addSignRow(value = '') {
  const li = el('li', {},
    el('input', { type: 'text', maxLength: 100, value, placeholder: '例如：眼白變黃', 'aria-label': '徵兆' }),
    el('button', { type: 'button', class: 'icon', title: '刪除這項', 'aria-label': '刪除這項', onclick: () => {
      li.remove();
      if (!$('#signs').children.length) addSignRow();
    } }, '✕'));
  $('#signs').append(li);
  return li;
}

function clearErrors() {
  form.querySelectorAll('[data-err]').forEach((e) => (e.textContent = ''));
  form.querySelectorAll('.invalid').forEach((e) => e.classList.remove('invalid'));
  $('#formError').hidden = true;
}

function showErrors(err) {
  $('#formError').textContent = err.message;
  $('#formError').hidden = false;
  for (const [field, msg] of Object.entries(err.errors || {})) {
    const slot = form.querySelector(`[data-err="${CSS.escape(field)}"]`);
    if (slot) {
      slot.textContent = msg;
      slot.closest('.field')?.classList.add('invalid');
    }
  }
  form.querySelector('.invalid input, .invalid textarea, .invalid select')?.focus();
}

function updateCounts() {
  form.querySelectorAll('[data-count]').forEach((c) => {
    const len = form.elements[c.dataset.count].value.length;
    c.textContent = `${len} / 500`;
  });
}

function updateReviewWarn() {
  $('#reviewWarn').hidden = !(form.elements.status.value === 'PUBLISHED' && !form.elements.reviewedBy.value.trim());
}

function fillForm(s) {
  clearErrors();
  form.reset();
  state.editingId = s?.id ?? null;
  state.version = s?.version ?? null;

  $('#formTitle').textContent = s ? `編輯：${s.name}` : '新增症狀';
  $('#formMeta').textContent = s ? `最後修改 ${fmtTime(s.updatedAt)}（${s.updatedBy}）` : '';
  $('#deleteBtn').hidden = !s;

  form.elements.name.value = s?.name ?? '';
  form.elements.code.value = s?.code ?? '';
  form.elements.summary.value = s?.summary ?? '';
  form.elements.whenToSeeDoctor.value = s?.whenToSeeDoctor ?? '';
  form.elements.status.value = s?.status ?? 'DRAFT';
  form.elements.reviewedBy.value = s?.reviewedBy ?? '';
  form.elements.reviewedAt.value = s?.reviewedAt ?? '';
  form.querySelectorAll('input[name="severity"]').forEach((r) => (r.checked = r.value === s?.severity));
  form.querySelectorAll('input[name="category"]').forEach((r) => (r.checked = r.value === (s?.category ?? 'GENERAL')));
  form.querySelectorAll('input[name="parts"]').forEach((c) => (c.checked = !!s?.parts.includes(c.value)));

  $('#signs').replaceChildren();
  (s?.signs?.length ? s.signs : ['']).forEach((x) => addSignRow(x));

  updateCounts();
  updateReviewWarn();
  renderList();
}

function readForm() {
  const f = form.elements;
  return {
    name: f.name.value.trim(),
    code: f.code.value.trim(),
    category: form.querySelector('input[name="category"]:checked')?.value ?? null,
    severity: form.querySelector('input[name="severity"]:checked')?.value ?? null,
    parts: [...form.querySelectorAll('input[name="parts"]:checked')].map((c) => c.value),
    summary: f.summary.value.trim(),
    signs: [...$('#signs').querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean),
    whenToSeeDoctor: f.whenToSeeDoctor.value.trim(),
    status: f.status.value,
    reviewedBy: f.reviewedBy.value.trim() || null,
    reviewedAt: f.reviewedAt.value || null,
    version: state.version,
  };
}

async function edit(id) {
  try {
    fillForm(await api(`/api/admin/symptoms/${id}`));
  } catch (e) {
    toast(e.message, 'err');
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  const data = readForm();
  const btn = $('#saveBtn');
  btn.disabled = true;
  try {
    const saved = state.editingId
      ? await api(`/api/admin/symptoms/${state.editingId}`, { method: 'PUT', body: data })
      : await api('/api/admin/symptoms', { method: 'POST', body: data });
    await loadList();
    fillForm(saved);
    toast(`已儲存「${saved.name}」`);
  } catch (err) {
    showErrors(err);
  } finally {
    btn.disabled = false;
  }
});

$('#deleteBtn').addEventListener('click', async () => {
  const s = state.symptoms.find((x) => x.id === state.editingId);
  if (!s || !confirm(`確定要刪除「${s.name}」嗎？刪除後無法復原。\n\n只是不想公開的話，建議把狀態改成「已下架」。`)) return;
  try {
    await api(`/api/admin/symptoms/${s.id}`, { method: 'DELETE' });
    await loadList();
    fillForm(null);
    toast(`已刪除「${s.name}」`);
  } catch (err) {
    toast(err.message, 'err');
  }
});

$('#addSign').addEventListener('click', () => addSignRow().querySelector('input').focus());
$('#newBtn').addEventListener('click', () => { fillForm(null); form.elements.name.focus(); });
$('#cancelBtn').addEventListener('click', () => (state.editingId ? edit(state.editingId) : fillForm(null)));
form.addEventListener('input', () => { updateCounts(); updateReviewWarn(); });
form.addEventListener('change', updateReviewWarn);
['#search', '#filterStatus', '#filterSeverity', '#filterCategory'].forEach((s) => $(s).addEventListener('input', renderList));

// ---------- 稽核紀錄 ----------
async function loadAudit() {
  try {
    const logs = await api('/api/admin/audit-logs');
    $('#auditRows').replaceChildren(...logs.map((l) =>
      el('tr', { class: l.action === 'LOGIN_FAIL' ? 'fail' : '' },
        el('td', { class: 'small' }, fmtTime(l.occurredAt)),
        el('td', {}, l.username),
        el('td', {}, badge(ACTION[l.action] ?? l.action, `act-${l.action}`)),
        el('td', { class: 'code' }, l.target ?? ''),
        el('td', {}, l.detail ?? ''),
        el('td', { class: 'small muted' }, l.ipAddress ?? ''))));
  } catch (e) {
    toast(e.message, 'err');
  }
}
$('#reloadAudit').addEventListener('click', loadAudit);

// ---------- 使用者回報 ----------
/** 只允許 http/https 連結，避免 javascript: 之類的網址被點開 */
function safeLink(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return el('a', { href: u.href, target: '_blank', rel: 'noopener noreferrer' }, url);
    }
  } catch { /* 不是合法網址就當純文字 */ }
  return el('span', {}, url);
}

function feedbackItem(f) {
  const status = el('select', { 'aria-label': '處理狀態' },
    ...Object.entries(FB_STATUS).map(([v, label]) => el('option', { value: v, selected: v === f.status }, label)));
  const note = el('input', { type: 'text', maxLength: 500, value: f.adminNote ?? '', placeholder: '處理說明（選填，例如：已依衛福部公告修正）' });
  const save = el('button', { type: 'button', class: 'btn primary small' }, '儲存');
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      await api(`/api/admin/feedback/${f.id}`, { method: 'PATCH', body: { status: status.value, note: note.value.trim(), version: f.version } });
      toast(`回報 #${f.id} 已更新`);
      await loadFeedback();
    } catch (e) {
      toast(e.message, 'err');
      save.disabled = false;
    }
  });
  return el('li', { class: `feedback st-${f.status}` },
    el('div', { class: 'fb-head' },
      el('strong', {}, `#${f.id} ${f.targetName ?? '（未指定項目）'}`),
      badge(FB_CATEGORY[f.category] ?? f.category, 'cat-GENERAL'),
      badge(FB_PAGE[f.page] ?? f.page, 'st-DRAFT'),
      aiBadge(f.ai),
      el('span', { class: 'small muted' }, fmtTime(f.createdAt))),
    el('p', { class: 'fb-msg' }, f.message),
    f.sourceUrl ? el('p', { class: 'small' }, '來源：', safeLink(f.sourceUrl)) : '',
    f.contact ? el('p', { class: 'small muted' }, `聯絡方式：${f.contact}`) : '',
    f.handledBy ? el('p', { class: 'small muted' }, `${f.handledBy} 於 ${fmtTime(f.handledAt)} 處理`) : '',
    el('div', { class: 'fb-actions' }, status, note, save));
}

async function loadFeedback() {
  try {
    const st = $('#feedbackStatus').value;
    const rows = await api(`/api/admin/feedback${st ? `?status=${st}` : ''}`);
    $('#feedbackRows').replaceChildren(...suspectLast(rows).map(feedbackItem));
    $('#feedbackEmpty').hidden = rows.length > 0;
    await loadFeedbackCount();
  } catch (e) {
    toast(e.message, 'err');
  }
}

async function loadFeedbackCount() {
  const { new: n } = await api('/api/admin/feedback/count');
  $('#feedbackCount').textContent = n;
  $('#feedbackCount').hidden = !n;
}
$('#reloadFeedback').addEventListener('click', loadFeedback);
$('#feedbackStatus').addEventListener('change', loadFeedback);

// ---------- 衛教知識 ----------
/** 一篇文章的編輯卡；a 為 null 時是新增 */
function knowledgeItem(a) {
  const input = (name, props = {}) => el('input', { name, value: a?.[name] ?? '', ...props });
  const status = el('select', { name: 'status', 'aria-label': '狀態' },
    ...Object.entries(STATUS).map(([v, label]) => el('option', { value: v, selected: v === (a?.status ?? 'DRAFT') }, label)));
  const body = el('textarea', { name: 'body', rows: 5, maxLength: 3000, value: a?.body ?? '', placeholder: '用家長看得懂的話寫一般衛教，不做個別判斷' });
  const err = el('p', { class: 'error-banner', hidden: true });
  const f = el('form', { class: 'kn-form', noValidate: true },
    el('label', { class: 'field' }, el('span', {}, '標題 *'), input('title', { maxLength: 100 })),
    el('div', { class: 'row two' },
      el('label', { class: 'field' }, el('span', {}, '主題代碼（症狀或部位）'), input('topicCode', { maxLength: 60, placeholder: '例如：jaundice、head；空白表示一般育兒' })),
      el('label', { class: 'field' }, el('span', {}, '出處網址'), input('sourceUrl', { maxLength: 500, placeholder: 'https://' }))),
    el('label', { class: 'field' }, el('span', {}, '內容 *'), body),
    el('div', { class: 'row three' },
      el('label', { class: 'field' }, el('span', {}, '狀態'), status),
      el('label', { class: 'field' }, el('span', {}, '審閱者（發布必填）'), input('reviewedBy', { maxLength: 50, placeholder: '例如：王醫師（兒科）' })),
      el('label', { class: 'field' }, el('span', {}, '審閱日期'), input('reviewedAt', { type: 'date' }))),
    el('label', { class: 'field' }, el('span', {}, '審閱備註（不公開）'), input('adminNote', { maxLength: 500 })),
    err,
    el('div', { class: 'fb-actions' }, el('button', { type: 'submit', class: 'btn primary small' }, a ? '儲存' : '新增')));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const v = Object.fromEntries(new FormData(f));
    const data = { ...v, reviewedAt: v.reviewedAt || null, version: a?.version ?? null };
    try {
      await (a
        ? api(`/api/admin/knowledge/${a.id}`, { method: 'PUT', body: data })
        : api('/api/admin/knowledge', { method: 'POST', body: data }));
      toast(a ? `文章 #${a.id} 已更新` : '已新增文章');
      await loadKnowledge();
    } catch (x) {
      err.textContent = [x.message, ...Object.values(x.errors || {})].join('：');
      err.hidden = false;
    }
  });
  return el('li', { class: `feedback st-${a?.status === 'DRAFT' ? 'NEW' : a?.status ?? 'NEW'}` },
    a ? el('div', { class: 'fb-head' },
      el('strong', {}, `#${a.id}`),
      badge(KN_ROLE[a.authorRole] ?? a.authorRole, 'cat-GENERAL'),
      a.authorName ? el('span', { class: 'small' }, `署名：${a.authorName}`) : '',
      badge(STATUS[a.status], `st-${a.status}`),
      aiBadge(a.ai),
      el('span', { class: 'small muted' }, `${fmtTime(a.updatedAt)}（${a.updatedBy}）`)) : el('strong', {}, '新增衛教知識'),
    a?.sourceUrl ? el('p', { class: 'small' }, '出處：', safeLink(a.sourceUrl)) : '',
    f);
}

async function loadKnowledge() {
  try {
    const st = $('#knowledgeStatus').value;
    const rows = await api(`/api/admin/knowledge${st ? `?status=${st}` : ''}`);
    $('#knowledgeRows').replaceChildren(...suspectLast(rows).map(knowledgeItem));
    $('#knowledgeEmpty').hidden = rows.length > 0;
    await loadKnowledgeCount();
  } catch (e) {
    toast(e.message, 'err');
  }
}

async function loadKnowledgeCount() {
  const { draft: n } = await api('/api/admin/knowledge/count');
  $('#knowledgeCount').textContent = n;
  $('#knowledgeCount').hidden = !n;
}
$('#reloadKnowledge').addEventListener('click', loadKnowledge);
$('#knowledgeStatus').addEventListener('change', loadKnowledge);
$('#newKnowledge').addEventListener('click', () => {
  const item = knowledgeItem(null);
  $('#knowledgeRows').prepend(item);
  $('#knowledgeEmpty').hidden = true;
  item.querySelector('input').focus();
});

document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === t));
  for (const name of ['symptoms', 'feedback', 'knowledge', 'audit']) $(`#tab-${name}`).hidden = t.dataset.tab !== name;
  if (t.dataset.tab === 'audit') loadAudit();
  if (t.dataset.tab === 'feedback') loadFeedback();
  if (t.dataset.tab === 'knowledge') loadKnowledge();
}));

// ---------- 啟動 ----------
(async function init() {
  try {
    state.session = await api('/api/admin/session');
    $('#whoami').textContent = state.session.username;
    $('#logoutCsrf').value = state.session.csrfToken;
    state.parts = await api('/api/parts');
    renderPartChecks();
    await loadList();
    fillForm(null);
    await loadFeedbackCount();
    await loadKnowledgeCount();
    await loadClassifierStatus();
  } catch (e) {
    toast(`載入失敗：${e.message}`, 'err');
  }
})();
