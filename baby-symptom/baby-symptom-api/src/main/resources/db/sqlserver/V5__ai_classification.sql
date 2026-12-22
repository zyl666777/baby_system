-- Azure SQL／SQL Server 版，對應 db/migration 的同名檔案（H2、PostgreSQL 版）。
-- 之後改結構時，兩個資料夾要各新增一個相同版本號的檔案。
-- 可能有中文的欄位一律用 NVARCHAR，否則中文會變成問號。
-- =========================================================
-- V5：投稿分類模型的判斷結果（只給管理員排序參考，不自動處理）
-- 回報與衛教投稿各加五個欄位；模型沒放時這些欄位維持空白。
-- =========================================================
ALTER TABLE feedback ADD ai_spam_label VARCHAR(20);
ALTER TABLE feedback ADD ai_spam_score FLOAT;
ALTER TABLE feedback ADD ai_category   VARCHAR(20);
ALTER TABLE feedback ADD ai_model      VARCHAR(40);
ALTER TABLE feedback ADD ai_checked_at DATETIMEOFFSET(6);

ALTER TABLE knowledge_article ADD ai_spam_label VARCHAR(20);
ALTER TABLE knowledge_article ADD ai_spam_score FLOAT;
ALTER TABLE knowledge_article ADD ai_category   VARCHAR(20);
ALTER TABLE knowledge_article ADD ai_model      VARCHAR(40);
ALTER TABLE knowledge_article ADD ai_checked_at DATETIMEOFFSET(6);
