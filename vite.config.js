import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base: './' 讓打包後的檔案用相對路徑，
// 放在 GitHub Pages 的子路徑（https://帳號.github.io/repository名稱/）也能正常載入
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      // 六個頁面：形象首頁、症狀圖解、寶寶紀錄、育兒資源、ROP 3D 眼球、早產兒衛教助理
      input: {
        home: resolve(__dirname, 'index.html'),
        symptoms: resolve(__dirname, 'symptoms.html'),
        log: resolve(__dirname, 'log.html'),
        resources: resolve(__dirname, 'resources.html'),
        rop: resolve(__dirname, 'rop.html'),
        assistant: resolve(__dirname, 'assistant.html'),
      },
    },
  },
});
