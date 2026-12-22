// 網站層級的設定（都是公開資訊，不要放密碼或金鑰）

/**
 * 瀏覽人次的計數器，用免註冊的 Abacus（https://jasoncameron.dev/abacus/）。
 * 第一次有人瀏覽時自動建立；改掉 name 等於從 0 重新計數。設成 null 就不統計，首頁也不顯示。
 */
export const VISIT_COUNTER = { api: 'https://abacus.jasoncameron.dev', name: 'baby-symptom-3d-k7q2/visits' };
