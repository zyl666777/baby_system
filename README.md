# 寶寶症狀 3D 圖解（積木寶寶版）

用 Three.js 做的互動雛形：

- **形象首頁**（`index.html`）：說明網站是什麼、資料來源與最近更新（每日檢查發現來源連不上或內容有變動時，只寫在 GitHub Actions 的執行摘要，不會公開在網頁上），留言會送到後端，在管理後台的回報列表處理。左側導覽列可以收起；從首頁打開症狀圖解、寶寶紀錄、衛教資源、ROP 眼球時，會留在同一頁、顯示在右側（`views/home/pagesView.js`），直接開各頁網址也能單獨使用。
- **一般症狀**（`symptoms.html`）：點寶寶身上的部位或從清單選症狀，會標示相關部位，並顯示衛教：相關部位、可能看到的徵兆、居家照護。網站不替家長判斷何時就醫，統一寫「依情況就醫，請依照醫囑與護理師的出院衛教照護寶寶」（文字在 `data/symptoms.js` 的 `CARE_NOTE`）。
- **回報資訊錯誤**：每個症狀、補助金額、托育據點旁都有回報連結，可以送到後端資料庫，或改用 Google 表單／LINE。
- **寶寶紀錄**（`log.html`）：餵食、尿布、大便顏色、營養品（圖卡，用量由家長依醫囑填寫）、生長紀錄與趨勢圖，資料只存在瀏覽器，可匯出匯入備份。
- **早產兒衛教助理**（`assistant.html`，示範版）：目前只計算矯正年齡，其他衛教題目先停用，見下方「早產兒衛教助理」。
- **育兒資源**（`resources.html`）：選縣市看中央與縣市補助、補助試算、公共托育地圖與清單。
- **早產兒對比**：早產兒和足月寶寶並排，拉動出生週數（24–36 週）比較身長、體重、頭圍；點早產兒身上的部位看早產兒常見問題。

## 技術重點

線上版：https://zyl666777.github.io/baby_system/

| 症狀 3D 圖解 | 寶寶紀錄 | 育兒資源（托育地圖） |
| --- | --- | --- |
| ![症狀 3D 圖解](docs/screenshots/home.png) | ![寶寶紀錄](docs/screenshots/log.png) | ![育兒資源](docs/screenshots/resources.png) |

**JavaScript**
- 原生 ES Modules，不用前端框架；Vite 打包六個頁面（`index.html`、`symptoms.html`、`log.html`、`resources.html`、`rop.html`、`assistant.html`）
- ES class 寫的 MVC：每個頁面一個 Controller 類別，接 Model 類別和 View 類別（見下方「架構」）
- Three.js：用基本形狀拼出的 3D 寶寶（`BabyMesh extends THREE.Group`）、Raycaster 點選部位、鏡頭緩動、早產兒與足月寶寶並排縮放比較
- Leaflet 地圖：依縣市切換、據點圓點與縣市數量泡泡；tooltip 一律用文字節點（防 XSS）
- 上下跑馬燈用 CSS 動畫捲動，系統開啟「減少動態效果」時改為靜止
- 寶寶紀錄存在 `localStorage`，可匯出／匯入 JSON 備份；嬰兒紀錄卡有專用列印樣式，可列印或存成 PDF
- 畫面一律用 `el()` 建立 DOM、文字走 `textContent`，不用 `innerHTML` 拼接使用者資料

**物件導向**
- 前端：Model（`LogModel`、`SymptomModel`、`ResourceModel`、`FeedbackModel`、`KnowledgeModel`）、View、Controller 都是 class；用 `#private` 欄位與方法封裝狀態，`static` 放驗證規則與純函式（例如 `ResourceModel.estimate()`），getter 提供唯讀狀態
- 繼承：`FeedbackModel`、`KnowledgeModel` 繼承共用的 `ApiClient`（GET／POST 與錯誤處理）；`BabyMesh` 繼承 `THREE.Group`
- 後端 Spring Boot 分成 Controller／Service／Repository 三層；`ContentClassifier` 介面搭配 `OnnxContentClassifier` 實作，Service 只依賴介面（介面＋多型）
- JPA Entity（`Symptom`、`Feedback`、`KnowledgeArticle` 等），用 `@Version` 做樂觀鎖，避免兩位管理員同時修改互相覆蓋

**CSS**
- 衛教風格的柔和配色（綠、白、淺粉），不用紅色警示色；主要顏色用 CSS 變數（`--bg`、`--accent` 等）
- 卡片版面用 CSS Grid（`auto-fit` + `minmax`），手機寬度改為單欄
- 下方跑馬燈固定在視窗底部（`position: fixed`）
- 嬰兒紀錄卡的 `@media print`：列印時只印紀錄卡

**SQL／後端**
- Flyway 版本化遷移 `V1`–`V5`（資料表、種子資料、回報、衛教知識、AI 分類欄位）
- 內容審閱流程：`DRAFT` → `PUBLISHED` → `ARCHIVED`，前台只顯示已發布內容
- 公開 API 有頻率限制（依 IP 雜湊：回報 10 分鐘 5 次、投稿 1 小時 3 次）與蜜罐欄位
- Spring Security：管理後台用表單登入、需要 ADMIN 角色；後台修改資料要 CSRF token；未列出的路徑預設拒絕

**資料**
- 全國 530 筆公設民營托嬰中心與社區公共托育家園（衛福部名冊），用 `scripts/childcare-csv-to-json.mjs` 從 CSV 轉成 JSON，並用 OpenStreetMap 補座標

## 執行

1. 安裝 [Node.js](https://nodejs.org/)（LTS 版）
2. 用 VS Code 開啟這個資料夾，按 `Ctrl + ~` 開終端機
3. 輸入：

```
npm install
npm run dev
```

4. 打開終端機顯示的網址（通常是 http://localhost:5173）

## 架構（MVC）

```
src/
├── home.js、main.js、log.js、resources.js、rop.js  進入點：只負責啟動 Controller
├── data/                  靜態資料
│   ├── symptoms.js        部位、症狀衛教（一般＋早產兒）、依情況就醫的固定說明
│   ├── growth.js          各週數出生時的身長、體重、頭圍（約略值，參考 Fenton 曲線）
│   ├── logOptions.js      紀錄頁的選項：餵食、尿布、營養品、大便顏色、提醒文字
│   └── policies.js        中央補助規則、22 縣市生育獎勵、托育查詢連結（都附來源與查證日期）
├── models/                Model 類別：狀態與規則，不碰 DOM
│   ├── apiClient.js       ApiClient：和後端溝通的基底類別（GET／POST、錯誤處理）
│   ├── symptomModel.js    SymptomModel：讀取症狀（本機或 API）、篩選、選取、早產兒對比計算
│   ├── logModel.js        LogModel：紀錄的 localStorage 存取、統計、生長資料、備份
│   ├── resourceModel.js   ResourceModel：補助試算 estimate()、縣市切換、托育據點篩選
│   ├── feedbackModel.js   FeedbackModel extends ApiClient：回報的驗證規則、送出方式
│   └── knowledgeModel.js  KnowledgeModel extends ApiClient：衛教知識讀取與投稿
├── views/                 View 類別：只負責畫面，操作透過 handlers 回報
│   ├── babyMesh.js        BabyMesh extends THREE.Group：用基本形狀拼出寶寶（之後可換成 .glb）
│   ├── sceneView.js       Three.js 場景、鏡頭、點選偵測、上色
│   ├── listView.js        症狀篩選與清單
│   ├── panelView.js       右側說明面板
│   ├── compareView.js     模式切換、早產兒對比卡
│   ├── loadingView.js     症狀圖解的「載入中」與載入失敗提示
│   ├── log/               紀錄頁的各區塊（寶寶資料、快速紀錄、營養品圖卡、今天、生長、備份）
│   ├── resources/         育兒資源頁：政策表、試算、Leaflet 地圖、據點清單
│   └── shared/            共用元件：「回報資訊錯誤」與「分享衛教知識」對話框、InfoTicker 上下跑馬燈、embedded（放在首頁右側時藏起頁內導覽）
├── controllers/           Controller 類別：接收操作 → 更新 Model → 叫 View 重畫
│   ├── symptomController.js   SymptomController
│   ├── logController.js       LogController
│   ├── resourceController.js  ResourceController
│   ├── feedbackController.js  FeedbackController：回報功能，症狀頁和育兒資源頁共用
│   └── knowledgeController.js KnowledgeController：衛教知識（有後端時開放投稿）
└── utils/                 共用小工具函式（建立 DOM 元素 el()、日期格式）
```

資料流向：使用者操作 → View 回報給 Controller → Controller 更新 Model → Controller 用 Model 的資料叫 View 重畫。
View 只從 Controller 接收要畫的資料，從不修改 Model 的狀態（少數 View 會直接讀 Model 的 static 常數，例如回報類別、地圖連結），要換畫面（例如改用 React）或換資料來源（例如改接 API）時只需要改其中一邊。

| 其他檔案 | 用途 |
| --- | --- |
| `index.html`、`symptoms.html`、`log.html`、`resources.html`、`rop.html` | 五個頁面的 HTML |
| `src/style.css`、`src/log.css`、`src/resources.css` | 樣式，含手機版 |
| `public/data/childcare.json` | 托育據點資料（打包時原樣複製） |
| `scripts/childcare-csv-to-json.mjs` | 把官方名冊 CSV 轉成上面的 JSON |
| `vite.config.js` | 打包設定：相對路徑、六個頁面 |

## 育兒資源頁的資料

**補助金額**在 `src/data/policies.js`。政策每年會變，改金額時一併更新 `checkedAt`（查證日期）。
縣市生育獎勵目前取自民間整理，畫面會標「待查證」；逐一對照縣市政府公告後，把 `COUNTY_BONUS_SOURCE.verified` 改成 `true`。

**托育據點**是衛福部〈公設民營托嬰中心及社區公共托育家園名冊〉（114.12.31）全國 530 筆，含電話與核定收托人數。座標由 OpenStreetMap 查詢；台灣門牌多半查不到，大多數只精確到路段或村里（`approx: true`，清單會標「地圖位置為路段概略」）。換新版名冊：

1. 下載衛福部〈公設民營托嬰中心及社區公共托育家園名冊〉PDF
2. 用 Excel「資料 → 取得資料 → 從 PDF」匯入，留下欄位名稱那一列和資料列，另存「CSV UTF-8」
   需要的欄位：`縣市別,區域,機構名稱,設立別,地址,電話,核定收托人數`（可另加 `緯度,經度`）
3. 執行（`--geocode` 會用 OpenStreetMap 查座標，每秒 1 筆，幾百筆要等幾分鐘；先把腳本裡的 `CONTACT` 改成你的專案網址）：

```
node scripts/childcare-csv-to-json.mjs 名冊.csv --geocode
```

門牌查不到時會改查「縣市＋區＋路段」（沒有路名就查村里），結果須落在同一區才採用。查不到座標的據點仍會出現在清單，附「在 Google 地圖開啟」連結。地圖底圖來自 OpenStreetMap，頁面右下角保留其標示。

## 回報資訊錯誤

把 `.env.example` 複製成 `.env`，依情況設定（改完要重新 `npm run dev` 或重新打包）：

| 設定 | 效果 |
| --- | --- |
| `VITE_API_URL` | 回報直接寫進後端資料庫（`feedback` 資料表），管理後台「使用者回報」分頁處理 |
| `VITE_FEEDBACK_FORM_URL` | 沒有後端時，顯示「開啟回報表單」按鈕（Google 表單） |
| `VITE_LINE_URL` | 顯示「用 LINE 回報」按鈕（LINE 官方帳號加好友連結） |

沒有後端時，使用者按「複製內容」把整理好的回報文字貼到表單或 LINE。
後端另外可以設定 `LINE_CHANNEL_TOKEN`、`LINE_ADMIN_USER_ID`，有新回報時推播到管理員的 LINE（見後端 `application.properties`）。

GitHub Pages 部署時，到 GitHub repo 的 Settings → Secrets and variables → Actions → **Variables** 新增同名變數，workflow 打包時會帶進去。

## 早產兒衛教助理（示範版）

目前只開放**計算矯正年齡**。矯正年齡的說明和 ROP 共 21 題先停用，內容仍保留；審閱後在 `src/data/preemieGuide.js` 的 `ACTIVE_TOPICS` 加回 `'age'` 或 `'rop'`，再執行 `node scripts/export-assistant-guide.mjs`，並把 `assistant.html` 的介紹文字改回來。危險徵兆的就醫提醒一直開著，不受這個設定影響。

每句話依序：檢查危險徵兆 → 決定用哪些工具 → 組出附出處的回答。「決定用哪些工具」有兩種方式：

- **規則版（預設）**：全部在瀏覽器裡執行，不送出任何文字。口語或少見的說法會聽不懂。
- **Claude 版（選用）**：後端請 Claude 判讀家長在問哪一題，只拿回文章代碼、危險程度和日期，畫面上的答案仍是衛教原文。失敗、逾時或次數用完時，自動改用規則版。

| 檔案 | 用途 |
| --- | --- |
| `src/data/preemieGuide.js` | 21 題衛教內容與資料來源，助理只引用這裡的原文 |
| `src/models/assistant/safety.js` | 危險徵兆、用藥、診斷的界線；認不得的說法也會附上 119 提醒 |
| `src/models/assistant/correctedAge.js`、`slots.js` | 算矯正年齡；從句子裡找出生日期、週數、預產期 |
| `src/models/assistant/retriever.js` | 查資料（BM25），找不到就說不知道 |
| `src/models/assistant/assistantModel.js` | 決定用哪些工具、組合回答 |
| `src/models/assistant/questionReader.js` | 呼叫後端的 Claude 判讀；沒開啟或失敗時回傳 null |

危險徵兆先用規則檢查，認得的話馬上顯示，不送出文字；Claude 只能再多攔，不能取消。

### 開啟 Claude 版

1. 後端設定環境變數 `ANTHROPIC_API_KEY`（只放後端，不要寫進程式或貼到前端）和 `ASSISTANT_ENABLED=true`，見 `baby-symptom/baby-symptom-api/README.md`。
2. 前端設定 `VITE_API_URL`（後端網址）和 `VITE_ASSISTANT_AI=on`，重新打包。頁面的隱私說明會自動改成「問題會送到 Anthropic」。
3. 在 Anthropic Console 設定每月用量上限。

改了 `preemieGuide.js` 要執行 `node scripts/export-assistant-guide.mjs`，把內容同步給後端。

測試（Node 20 以上，都不會呼叫 Claude）：

- `node scripts/assistant-eval/run.mjs`：規則版的題庫，危險題沒攔下時會回傳錯誤
- `node --test scripts/assistant-eval/reader.test.mjs`：接上 Claude 後的流程，用假的判讀結果

Claude 版的真實答對率還沒有測過。

盲測紀錄（題目先寫好、沒看過結果就跑；跑完才拿來改規則，所以現在全部通過不代表真實答對率）：

| 日期 | 題數 | 整體 | 危險徵兆攔下 | 誤報危險 |
| --- | --- | --- | --- | --- |
| 2026-12-28 第 1 輪 | 42 | 32 | 8/8 | 0 |
| 2026-12-28 第 2 輪 | 44 | 27 | 3/10 | 0 |
| 2026-12-28 第 3 輪 | 49 | 33 | 8/14 | 0 |

> 內容尚未經醫護人員審閱，所以頁面設了 `noindex`，也沒有放進 `sitemap.xml`。審閱後再拿掉。

## Google 搜尋

- `public/google7822c0c6c59060ce.html`：Google Search Console 的驗證檔，打包時原樣複製。驗證通過後也要留著，刪掉會失去驗證。
- `public/sitemap.xml`：網站地圖。新增頁面時加一行網址，並在新頁面的 `<head>` 寫上標題、簡介和 `canonical` 網址。
- 網站換網址時，`sitemap.xml` 和五個頁面 `<head>` 裡的網址都要一起改。

## 下一步

- 換成真的模型：用 `GLTFLoader` 載入 .glb，模型裡的物件名稱對應 `data/symptoms.js` 的 `parts`，替換 `views/babyMesh.js` 即可（head、chest、belly、diaper、arms、legs）
- 接後端：把 `.env.example` 複製成 `.env`，取消註解 `VITE_API_URL`，重新 `npm run dev`，資料就會改從 `baby-symptom-api` 讀取（連不到時自動改用本機資料）

> 症狀內容為示範，公開前請由兒科醫師或護理師審閱。
