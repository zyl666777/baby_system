# 寶寶症狀 3D 圖解：後端與資料庫

前端（症狀圖解、寶寶紀錄、育兒與衛教資源）在 repo 根目錄，見根目錄的 README。

| 資料夾 | 內容 | 狀態 |
| --- | --- | --- |
| `baby-symptom-api/` | Java 後端（Spring Boot）、管理後台、使用者回報、衛教知識庫、投稿分類模型介面 | 目前用 H2 開發資料庫；`mvn test` 可跑測試 |
| `sqlserver/` | SQL Server 建表、示範資料、CSV 匯入程序、Excel 填寫範本、關聯圖 | 可在 SSMS 執行（尚未在真實 SQL Server 測試過） |

各資料夾裡的 README 有詳細說明。投稿分類模型的訓練方式見根目錄的 `ml/README.md`。

> 症狀內容為示範，正式公開前請由兒科醫護審閱。
