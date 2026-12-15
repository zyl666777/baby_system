// 症狀圖解頁的進入點：只負責啟動 Controller
import { mountTickers } from './views/shared/infoTicker.js';
import { startSymptomApp } from './controllers/symptomController.js';

mountTickers();
startSymptomApp();
