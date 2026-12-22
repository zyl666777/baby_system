// 症狀圖解頁的進入點：啟動 Controller，並記一次瀏覽
import { VisitModel } from './models/visitModel.js';
import { InfoTicker } from './views/shared/infoTicker.js';
import { SymptomController } from './controllers/symptomController.js';

InfoTicker.mountAll();
SymptomController.start();
new VisitModel().record();
