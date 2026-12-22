// ROP 眼球頁的進入點：啟動 Controller，並記一次瀏覽
import { VisitModel } from './models/visitModel.js';
import { InfoTicker } from './views/shared/infoTicker.js';
import './rop.css';
import { RopController } from './controllers/ropController.js';

InfoTicker.mountAll();
new RopController().start();
new VisitModel().record();
