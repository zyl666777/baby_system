// 育兒資源頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { markEmbedded } from './views/shared/embedded.js';
import './resources.css';
import { ResourceController } from './controllers/resourceController.js';

markEmbedded();
InfoTicker.mountAll();
new ResourceController().start();
