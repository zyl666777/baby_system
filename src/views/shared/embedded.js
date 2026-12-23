// 頁面放在首頁右側（iframe）時，外層已經有導覽列，就藏起頁面自己的導覽按鈕。
// 直接打開（例如從 Google 搜尋點進來）時不受影響。
import './embedded.css';

export function markEmbedded() {
  if (window.frameElement) document.documentElement.classList.add('embedded'); // 被別的網站嵌入時 frameElement 是 null，按鈕照樣保留
}
