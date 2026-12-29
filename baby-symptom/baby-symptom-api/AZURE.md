# 上架到 Azure（App Service F1 + Azure SQL 免費方案）

本機開發不受影響：沒有設定 `SPRING_PROFILES_ACTIVE=azure` 時，後端照常用 H2。

> 帳號密碼一律自己在 Azure 入口網站輸入，不要寫進程式、不要上傳 GitHub、不要貼在聊天裡。

## 1. 建立 Azure SQL 資料庫

1. 開啟 https://aka.ms/azuresqlhub ，在「Create a database」選 **Start free**。
2. 建立新的伺服器：記下伺服器名稱（`xxx.database.windows.net` 的 `xxx`），驗證方式選 SQL 驗證，自己設定管理員帳號和密碼。
3. 額度用完的行為選 **Auto-pause the database until next month**（自動暫停到下個月）。
4. 建立前確認預估每月費用是 0。
5. 到伺服器的「網路 / Networking」，選「選取的網路」，並勾選 **允許 Azure 服務和資源存取此伺服器**。

這個選項會讓 Azure 上的其他服務也能嘗試連線，所以資料庫密碼要夠長、夠亂。

## 2. 建立 App Service

建立 Web App：發布「程式碼」、執行階段 **Java 21**、Java 網頁伺服器 **Java SE**、作業系統 **Linux**、定價方案 **Free F1**，區域和資料庫相同。

在「環境變數 → 應用程式設定」新增：

| 名稱 | 值 |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `azure` |
| `AZURE_SQL_SERVER` | 伺服器名稱，只填 `xxx`，不含 `.database.windows.net` |
| `AZURE_SQL_DATABASE` | 資料庫名稱 |
| `AZURE_SQL_USER` | 資料庫帳號 |
| `AZURE_SQL_PASSWORD` | 資料庫密碼 |
| `ADMIN_PASSWORD` | 管理後台密碼（帳號預設 `admin`，可用 `ADMIN_USERNAME` 改） |
| `FEEDBACK_IP_SALT` | 一串隨機亂碼 |
| `JAVA_OPTS` | `-Xmx384m -XX:+UseSerialGC` |
| `WEBSITES_CONTAINER_START_TIME_LIMIT` | `600`（預設 230 秒，資料庫剛好在休眠時可能不夠） |

選填：`CORS_ALLOWED_ORIGINS`（前端網域，預設 `https://zyl666777.github.io`）、`LINE_CHANNEL_TOKEN`、`LINE_ADMIN_USER_ID`；要開啟早產兒助理的 Claude 判讀時，加 `ANTHROPIC_API_KEY` 和 `ASSISTANT_ENABLED=true`（會產生費用）。

少了資料庫、`ADMIN_PASSWORD` 或 `FEEDBACK_IP_SALT` 時，程式會直接啟動失敗，避免用預設密碼上線。

## 3. 打包和部署

在 `baby-symptom-api` 資料夾：

```powershell
.\mvnw.cmd clean package
az login
az webapp deploy --resource-group <資源群組> --name <Web App 名稱> --src-path target/baby-symptom-api-0.1.0.jar --type jar
```

第一次啟動會自動建表並填入 19 個症狀。開 `https://<Web App 網址>/api/symptoms` 看得到資料就成功了，管理後台在 `/admin/`。

## 4. 讓網站改讀 Azure

GitHub repo 的 Settings → Secrets and variables → Actions → **Variables** 新增 `VITE_API_URL`，值是 Web App 網址（結尾不要加 `/`）。
`.github/workflows/deploy-pages.yml` 打包時會帶進這個變數。要開啟早產兒助理的 Claude 判讀時，再新增 `VITE_ASSISTANT_AI`，值是 `on`。

## 使用免費額度要注意

- 每月 100,000 vCore 秒，以 0.5 vCore 計算約可醒著 55 小時。算的是資料庫醒著的時間，不是資料筆數或更新次數。
- 閒置 15 分鐘才會休眠，這 15 分鐘也算在內，所以每次被喚醒至少用掉約 15 分鐘，一個月大約可以喚醒 200 次。
- 後端閒置約一分鐘後會關閉所有資料庫連線，讓資料庫能休眠。**不要用 UptimeRobot 之類的服務定時呼叫 API**，會一直把它叫醒。
- **SSMS 或 VS Code 的 SQL 擴充套件用完要中斷連線**，開著也會持續消耗額度。
- 休眠後第一次開啟約要等一分鐘。展示前先開一次網站。
- 前端連不到後端時會自動改用內建的症狀資料，額度用完時症狀圖解仍可看，但回報、投稿和管理後台不能用。

## 不要在 Azure 資料庫執行 `sqlserver/` 的腳本

資料表由後端（Flyway）自動建立。`sqlserver/01_schema.sql` 會先**刪除**同名資料表，`04_run_import.sql` 則是讀本機 `C:\` 的 CSV，Azure SQL 讀不到。那些檔案只給自己電腦上的 SQL Server 用。

## 之後修改資料表

`src/main/resources/db/migration/`（H2）和 `src/main/resources/db/sqlserver/`（Azure SQL）要各新增一個同名檔案，例如 `V6__xxx.sql`。已經執行過的檔案不要修改。漏加其中一個時，`mvn test` 會失敗提醒。

本機 H2 裡自己新增或修改過的內容不會自動搬到 Azure。
