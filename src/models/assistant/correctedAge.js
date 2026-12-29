// 工具：算矯正年齡。純函式，不碰 DOM，也不存任何資料。
import { DAY } from '../../utils/date.js';

export const TERM_DAYS = 280; // 預產期 = 懷孕滿 40 週
const PRETERM_DAYS = 37 * 7;
const GA_MIN = 22 * 7;
const GA_MAX = 43 * 7;

/** 日期一律用「當天的 UTC 零點」計算，避免時區與日光節約時間造成差一天 */
export function toDay(y, m, d) {
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  return back.getUTCMonth() === m - 1 && back.getUTCDate() === d ? t : null; // 擋掉 2 月 30 日
}
export const today = (now = new Date()) => toDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
export const formatDay = (t) => new Date(t).toISOString().slice(0, 10);
/** '2026-09-01' → 日期；格式不對回傳 null */
export function parseIsoDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  return m ? toDay(+m[1], +m[2], +m[3]) : null;
}

/** 加減月份；目標月份沒有那一天時用月底 */
export function addMonths(t, n) {
  const d = new Date(t);
  const first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1);
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return first + (Math.min(d.getUTCDate(), end) - 1) * DAY;
}

/** 兩個日期相差幾個月又幾天 */
export function monthsBetween(from, to) {
  let months = Math.floor((to - from) / DAY / 28);
  while (addMonths(from, months) > to) months -= 1;
  return { months, days: Math.round((to - addMonths(from, months)) / DAY) };
}

const weeksText = (days) => `${Math.floor(days / 7)} 週${days % 7 ? `又 ${days % 7} 天` : ''}`;
function ageText({ months, days }) {
  if (months >= 24) return `${Math.floor(months / 12)} 歲${months % 12 ? ` ${months % 12} 個月` : ''}`;
  return [months && `${months} 個月`, days && `${days} 天`].filter(Boolean).join('又 ') || '0 天';
}

/**
 * @param {{ birth?: number, due?: number, gaDays?: number }} input 至少要有預產期，或「出生日期＋出生週數」
 * @returns {{ error: string } | { term: true } | { due, corrected, pmaDays, text: string[] }}
 */
export function correctedAge({ birth, due, gaDays }, now) {
  if (birth != null && birth > now) return { error: '出生日期在今天之後，請再確認一次。' };
  if (gaDays != null && (gaDays < GA_MIN || gaDays > GA_MAX)) return { error: '出生週數通常在 22 到 42 週之間，請再確認一次。' };
  let ga = gaDays;
  if (birth != null && due != null) {
    const fromDue = TERM_DAYS - (due - birth) / DAY;
    if (fromDue < GA_MIN || fromDue > GA_MAX) return { error: '出生日期和預產期差太多，請再確認一次。' };
    ga = fromDue; // 兩個都有時以預產期為準
  }
  if (ga != null && ga >= PRETERM_DAYS) return { term: true };
  const dueDay = due ?? birth + (TERM_DAYS - ga) * DAY;
  const text = [];
  let corrected = null;
  const pmaDays = TERM_DAYS + (now - dueDay) / DAY;
  if (now < dueDay) {
    text.push(`預產期是 ${formatDay(dueDay)}，還沒到，所以還沒有矯正年齡。從懷孕開始算，寶寶現在相當於 ${weeksText(pmaDays)}。`);
  } else {
    corrected = monthsBetween(dueDay, now);
    text.push(`寶寶現在的矯正年齡是 ${ageText(corrected)}（預產期 ${formatDay(dueDay)}，算到 ${formatDay(now)}）。`);
  }
  if (birth != null) text.push(`實際年齡是 ${ageText(monthsBetween(birth, now))}${ga != null ? `，出生時 ${weeksText(ga)}，提早了 ${weeksText(TERM_DAYS - ga)}` : ''}。`);
  if (corrected?.months >= 24) text.push('矯正年齡已滿 2 歲，還要不要繼續用，請問醫師。');
  return { due: dueDay, corrected, pmaDays, text };
}
