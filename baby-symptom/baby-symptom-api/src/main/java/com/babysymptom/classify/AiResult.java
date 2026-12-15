package com.babysymptom.classify;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.Instant;

/**
 * 投稿分類模型的判斷結果，存在回報與衛教投稿上，只給管理員排序參考。
 * 模型不會自動刪除、發布或修改任何內容。
 */
@Embeddable
public class AiResult {
    @Column(name = "ai_spam_label", length = 20)
    private String spamLabel;   // NORMAL 正常 / SPAM 垃圾 / MALICIOUS 惡意
    @Column(name = "ai_spam_score")
    private Double spamScore;   // 不是正常內容的機率（0–1），越高越可疑
    @Column(name = "ai_category", length = 20)
    private String category;    // WRONG / OUTDATED / LINK / KNOWLEDGE
    @Column(name = "ai_model", length = 40)
    private String model;       // 模型版本，方便之後比較
    @Column(name = "ai_checked_at")
    private Instant checkedAt;

    protected AiResult() {}

    public AiResult(Classification c) {
        this.spamLabel = c.spamLabel();
        this.spamScore = c.spamScore();
        this.category = c.category();
        this.model = c.model();
        this.checkedAt = Instant.now();
    }

    public String getSpamLabel() { return spamLabel; }
    public Double getSpamScore() { return spamScore; }
    public String getCategory() { return category; }
    public String getModel() { return model; }
    public Instant getCheckedAt() { return checkedAt; }
}
