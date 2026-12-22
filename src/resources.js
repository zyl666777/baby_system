// 育兒資源頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import './resources.css';
import { ResourceController } from './controllers/resourceController.js';

InfoTicker.mountAll();
new ResourceController().start();
