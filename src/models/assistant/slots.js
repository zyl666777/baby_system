// 從家長的話裡找出生日期、預產期、出生週數、實際年齡。輸入要先經過 normalize()。
import { DAY } from '../../utils/date.js';
import { addMonths, toDay } from './correctedAge.js';

const DATE = /(?:(民國)?(\d{2,4})(?:年|[-/.]))?(\d{1,2})(?:月|[-/.])(\d{1,2})(?:日|號)?/g;
const NEXT_DUE = 130 * DAY; // 預產期最多比今天晚這麼多（約 18 週）

/** 沒寫年份時，取最近一次已經過去的那天；預產期可以在未來幾個月內 */
function resolveYear(y, m, d, now, isDue) {
  if (y) {
    const n = Number(y);
    return toDay(n < 1911 ? (n < 200 ? n + 1911 : n) : n, m, d);
  }
  const limit = isDue ? now + NEXT_DUE : now;
  const year = new Date(now).getUTCFullYear() + 1;
  for (let k = year; k > year - 3; k -= 1) {
    const t = toDay(k, m, d);
    if (t != null && t <= limit) return t;
  }
  return null;
}

/** @returns {{ birth?: number, due?: number, gaDays?: number, approx?: boolean, badDate?: boolean }} */
export function readSlots(q, now) {
  const slots = {};
  for (const m of q.matchAll(DATE)) {
    const isDue = /預產[期日][^\d]{0,5}$/.test(q.slice(0, m.index));
    const t = resolveYear(m[2], +m[3], +m[4], now, isDue);
    if (t == null) slots.badDate = true;
    else if (isDue) slots.due = t;
    else slots.birth ??= t;
  }
  const rest = q.replace(DATE, ' ');

  const ga = /(\d{2})週(?!大)(?:又?(\d)天)?/.exec(rest) ?? /(\d{2})\+(\d)(?!\d)/.exec(rest);
  if (ga) slots.gaDays = Number(ga[1]) * 7 + Number(ga[2] ?? 0);

  if (slots.birth == null) {
    const age = /(\d{1,3})(個月|週|天)(?=大)/.exec(rest)
      ?? /(?:現在|已經|目前|出生第|出生後|實際年齡|滿)[^\d]{0,3}(\d{1,3})(個月|天)/.exec(rest);
    if (age) {
      const n = Number(age[1]);
      slots.birth = age[2] === '個月' ? addMonths(now, -n) : now - n * (age[2] === '週' ? 7 : 1) * DAY;
      slots.approx = true; // 只知道「4 個月大」，結果是概略值
    }
  }
  return slots;
}

export const canCalculate = (s) => s.due != null || (s.birth != null && s.gaDays != null);
