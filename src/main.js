// 症狀圖解頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { SymptomController } from './controllers/symptomController.js';

InfoTicker.mountAll();
SymptomController.start();
