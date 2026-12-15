// 育兒資源頁的進入點：只負責啟動 Controller
import { mountTickers } from './views/shared/infoTicker.js';
import './resources.css';
import { startResourceApp } from './controllers/resourceController.js';

mountTickers();
startResourceApp();
