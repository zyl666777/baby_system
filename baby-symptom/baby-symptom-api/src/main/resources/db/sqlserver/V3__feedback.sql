-- Azure SQL／SQL Server 版，對應 db/migration 的同名檔案（H2、PostgreSQL 版）。
-- 之後改結構時，兩個資料夾要各新增一個相同版本號的檔案。
-- 可能有中文的欄位一律用 NVARCHAR，否則中文會變成問號。
-- =========================================================
-- V3：使用者回報資訊錯誤
-- 前台任何人都能送出，所以只存必要欄位；IP 只存雜湊值（用來擋洗版，不保留原始 IP）。
-- =========================================================
CREATE TABLE feedback (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    created_at    DATETIMEOFFSET(6)     NOT NULL,
    page          VARCHAR(20)   NOT NULL,              -- SYMPTOM 症狀頁 / RESOURCE 育兒資源頁 / OTHER
    target_code   NVARCHAR(60),                         -- 症狀代碼、縣市 id 或據點名稱
    target_name   NVARCHAR(100),                        -- 顯示名稱（方便管理員閱讀）
    category      VARCHAR(20)   NOT NULL,              -- WRONG 內容錯誤 / OUTDATED 資料過期 / LINK 連結失效 / OTHER
    message       NVARCHAR(1000) NOT NULL,              -- 回報內容
    source_url    NVARCHAR(500),                        -- 正確資訊的來源網址
    contact       NVARCHAR(100),                        -- 聯絡方式（選填）
    status        VARCHAR(20)   NOT NULL DEFAULT 'NEW',
    admin_note    NVARCHAR(500),                        -- 管理員處理說明
    handled_by    NVARCHAR(50),
    handled_at    DATETIMEOFFSET(6),
    ip_hash       VARCHAR(64),
    version       BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT ck_feedback_page     CHECK (page     IN ('SYMPTOM', 'RESOURCE', 'OTHER')),
    CONSTRAINT ck_feedback_category CHECK (category IN ('WRONG', 'OUTDATED', 'LINK', 'OTHER')),
    CONSTRAINT ck_feedback_status   CHECK (status   IN ('NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'))
);

CREATE INDEX ix_feedback_status  ON feedback(status, created_at);
