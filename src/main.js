// 症狀圖解頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { markEmbedded } from './views/shared/embedded.js';
import { SymptomController } from './controllers/symptomController.js';

markEmbedded();
InfoTicker.mountAll();
SymptomController.start();
