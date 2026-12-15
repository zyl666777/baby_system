/* =========================================================
   05：使用者回報資訊錯誤（SQL Server 版）
   對應後端 Flyway V3__feedback.sql。在 01_schema.sql 之後執行。
   前台任何人都能送出，所以只存必要欄位；IP 只存雜湊值。
   ========================================================= */
IF OBJECT_ID(N'dbo.feedback', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.feedback (
        id            BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_feedback PRIMARY KEY,
        created_at    DATETIME2(0)    NOT NULL CONSTRAINT df_feedback_created DEFAULT SYSUTCDATETIME(),
        page          VARCHAR(20)     NOT NULL,   -- SYMPTOM 症狀頁 / RESOURCE 育兒資源頁 / OTHER
        target_code   NVARCHAR(60)    NULL,       -- 症狀代碼、縣市 id
        target_name   NVARCHAR(100)   NULL,       -- 顯示名稱
        category      VARCHAR(20)     NOT NULL,   -- WRONG / OUTDATED / LINK / OTHER
        message       NVARCHAR(1000)  NOT NULL,   -- 回報內容
        source_url    NVARCHAR(500)   NULL,       -- 正確資訊的來源
        contact       NVARCHAR(100)   NULL,       -- 聯絡方式（選填）
        status        VARCHAR(20)     NOT NULL CONSTRAINT df_feedback_status DEFAULT 'NEW',
        admin_note    NVARCHAR(500)   NULL,
        handled_by    NVARCHAR(50)    NULL,
        handled_at    DATETIME2(0)    NULL,
        ip_hash       CHAR(64)        NULL,
        version       BIGINT          NOT NULL CONSTRAINT df_feedback_version DEFAULT 0,
        CONSTRAINT ck_feedback_page     CHECK (page     IN ('SYMPTOM', 'RESOURCE', 'OTHER')),
        CONSTRAINT ck_feedback_category CHECK (category IN ('WRONG', 'OUTDATED', 'LINK', 'OTHER')),
        CONSTRAINT ck_feedback_status   CHECK (status   IN ('NEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED')),
        CONSTRAINT ck_feedback_url      CHECK (source_url IS NULL OR source_url LIKE 'http://%' OR source_url LIKE 'https://%')
    );
    CREATE INDEX ix_feedback_status ON dbo.feedback(status, created_at DESC);
END
GO

/* 常用查詢：待處理的回報，依項目彙總（同一個項目被多人回報，優先處理） */
-- SELECT target_name, COUNT(*) AS [回報數], MIN(created_at) AS [最早回報]
-- FROM dbo.feedback WHERE status = 'NEW'
-- GROUP BY target_name ORDER BY COUNT(*) DESC;
