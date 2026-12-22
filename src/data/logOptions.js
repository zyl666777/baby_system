// 寶寶紀錄頁的選項與文字

export const FEED = { breastL: '親餵 左', breastR: '親餵 右', bottle: '瓶餵' };
export const DIAPER = { wet: '濕', dirty: '便', both: '濕＋便' };

// 營養品圖卡。id 會存進紀錄，不要改；新增項目時，也要在 views/log/supplementView.js 的 ART 加插圖
export const SUPPLEMENTS = [
  { id: 'vitamin', label: '綜合維生素' },
  { id: 'iron', label: '鐵劑' },
  { id: 'fortifier', label: '母乳添加劑' },
  { id: 'probiotic', label: '益生菌' },
];
export const MAX_AMOUNT_LENGTH = 20;

// 簡化的大便顏色選項；偏白、紅黑屬於需要注意的顏色
export const STOOL_COLORS = [
  { id: 'yellow', label: '黃', hex: '#e6b422' },
  { id: 'green', label: '綠', hex: '#6b8e23' },
  { id: 'brown', label: '褐', hex: '#8b5a2b' },
  { id: 'pale', label: '偏淡／灰白', hex: '#e8e2c8', warn: 'pale' },
  { id: 'red', label: '帶血／黑', hex: '#7a1f1f', warn: 'blood' },
];

export const STOOL_WARNINGS = {
  pale: '大便偏淡或灰白，請對照兒童健康手冊的「嬰兒大便辨識卡」，依情況就醫，並依照醫囑與護理師的出院衛教照護寶寶。',
  blood: '大便帶血或呈黑色，請依情況就醫，並依照醫囑與護理師的出院衛教照護寶寶。',
};

export const GROWTH_METRICS = {
  weight: { label: '體重', unit: 'kg' },
  length: { label: '身長', unit: 'cm' },
  head: { label: '頭圍', unit: 'cm' },
};

export const ML = { initial: 60, step: 10, min: 10, max: 400 };
