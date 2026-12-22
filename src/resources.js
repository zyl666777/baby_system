// 育兒資源頁的進入點：啟動 Controller，並記一次瀏覽
import { VisitModel } from './models/visitModel.js';
import { InfoTicker } from './views/shared/infoTicker.js';
import './resources.css';
import { ResourceController } from './controllers/resourceController.js';

InfoTicker.mountAll();
new ResourceController().start();
new VisitModel().record();
