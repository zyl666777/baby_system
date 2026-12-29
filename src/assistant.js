// 早產兒衛教助理的進入點：只負責啟動 Controller
import { InfoTicker } from './views/shared/infoTicker.js';
import { markEmbedded } from './views/shared/embedded.js';
import './assistant.css';
import { AssistantController } from './controllers/assistantController.js';

markEmbedded();
InfoTicker.mountAll();
new AssistantController().start();
