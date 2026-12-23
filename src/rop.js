// ROP 眼球頁的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { markEmbedded } from './views/shared/embedded.js';
import './rop.css';
import { RopController } from './controllers/ropController.js';

markEmbedded();
InfoTicker.mountAll();
new RopController().start();
