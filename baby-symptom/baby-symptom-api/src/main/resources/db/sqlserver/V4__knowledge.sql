-- Azure SQL／SQL Server 版，對應 db/migration 的同名檔案（H2、PostgreSQL 版）。
-- 之後改結構時，兩個資料夾要各新增一個相同版本號的檔案。
-- 可能有中文的欄位一律用 NVARCHAR，否則中文會變成問號。
-- =========================================================
-- V4：衛教知識庫
-- 家長或醫護人員從前台投稿（一律先存成草稿），管理員審閱、修改後發布。
-- 只有 PUBLISHED 會出現在前台，也是之後衛教問答 agent 的檢索來源。
-- =========================================================
CREATE TABLE knowledge_article (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    title         NVARCHAR(100) NOT NULL,
    body          NVARCHAR(3000) NOT NULL,              -- 衛教內容（純文字，前台用 textContent 顯示）
    topic_code    NVARCHAR(60),                         -- 相關症狀代碼或部位代碼，例如 jaundice、head；空白表示一般育兒
    source_url    NVARCHAR(500),                        -- 出處網址
    author_role   VARCHAR(20)   NOT NULL,              -- PARENT 家長 / MEDICAL 醫護人員 / ADMIN 管理員直接新增
    author_name   NVARCHAR(50),                         -- 署名（選填，例如：王護理師）
    status        VARCHAR(20)   NOT NULL DEFAULT 'DRAFT',
    reviewed_by   NVARCHAR(50),                         -- 審閱者
    reviewed_at   DATE,
    admin_note    NVARCHAR(500),                        -- 審閱備註（不公開）
    created_at    DATETIMEOFFSET(6)     NOT NULL,
    updated_at    DATETIMEOFFSET(6)     NOT NULL,
    updated_by    NVARCHAR(50)  NOT NULL,
    ip_hash       VARCHAR(64),                         -- 投稿來源 IP 的雜湊，只用來擋洗版
    version       BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT ck_knowledge_role   CHECK (author_role IN ('PARENT', 'MEDICAL', 'ADMIN')),
    CONSTRAINT ck_knowledge_status CHECK (status      IN ('DRAFT', 'PUBLISHED', 'ARCHIVED'))
);

CREATE INDEX ix_knowledge_status ON knowledge_article(status, updated_at);
CREATE INDEX ix_knowledge_topic  ON knowledge_article(topic_code, status);
