// 寶寶紀錄頁的進入點：只負責啟動 Controller
import { mountTickers } from './views/shared/infoTicker.js';
import { startLogApp } from './controllers/logController.js';

mountTickers();
startLogApp();
