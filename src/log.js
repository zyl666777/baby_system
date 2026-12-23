// 寶寶紀錄頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { markEmbedded } from './views/shared/embedded.js';
import { LogController } from './controllers/logController.js';

markEmbedded();
InfoTicker.mountAll();
new LogController().start();
