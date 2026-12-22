// 寶寶紀錄頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { LogController } from './controllers/logController.js';

InfoTicker.mountAll();
new LogController().start();
