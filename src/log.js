// 寶寶紀錄頁的進入點：啟動 Controller，並記一次瀏覽
import { VisitModel } from './models/visitModel.js';
import { InfoTicker } from './views/shared/infoTicker.js';
import { LogController } from './controllers/logController.js';

InfoTicker.mountAll();
new LogController().start();
new VisitModel().record();
