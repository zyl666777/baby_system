-- =========================================================
-- V5：投稿分類模型的判斷結果（只給管理員排序參考，不自動處理）
-- 回報與衛教投稿各加五個欄位；模型沒放時這些欄位維持空白。
-- =========================================================
ALTER TABLE feedback ADD COLUMN ai_spam_label VARCHAR(20);
ALTER TABLE feedback ADD COLUMN ai_spam_score DOUBLE PRECISION;
ALTER TABLE feedback ADD COLUMN ai_category   VARCHAR(20);
ALTER TABLE feedback ADD COLUMN ai_model      VARCHAR(40);
ALTER TABLE feedback ADD COLUMN ai_checked_at TIMESTAMP;

ALTER TABLE knowledge_article ADD COLUMN ai_spam_label VARCHAR(20);
ALTER TABLE knowledge_article ADD COLUMN ai_spam_score DOUBLE PRECISION;
ALTER TABLE knowledge_article ADD COLUMN ai_category   VARCHAR(20);
ALTER TABLE knowledge_article ADD COLUMN ai_model      VARCHAR(40);
ALTER TABLE knowledge_article ADD COLUMN ai_checked_at TIMESTAMP;
