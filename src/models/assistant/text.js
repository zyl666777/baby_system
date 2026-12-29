// 助理共用的文字整理：全形轉半形、異體字、中文數字。不碰 DOM。
const DIGIT = { 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

function chineseToNumber(s) {
  if (!s.includes('十')) return [...s].map((c) => DIGIT[c]).join('');
  const [tens, ones] = s.split('十');
  return String((DIGIT[tens] ?? 1) * 10 + (DIGIT[ones] ?? 0));
}

/** 「二十八周」→「28週」。只轉單位前面的中文數字，避免動到「一直」「一般」 */
export function normalize(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/周/g, '週')
    .replace(/臺/g, '台')
    .replace(/[一二兩三四五六七八九十]+(?=\s*(個月|個禮拜|週|天|日|月|年|期))/g, chineseToNumber)
    .replace(/個禮拜|禮拜/g, '週')
    .replace(/(\d)\s+(?=[\u4e00-\u9fff])/g, '$1')
    .replace(/([\u4e00-\u9fff])\s+(?=\d)/g, '$1')
    .trim();
}
