package com.babysymptom.feedback;

import com.babysymptom.classify.AiResult;
import com.babysymptom.classify.Classification;
import jakarta.persistence.*;
import java.time.Instant;

/** 使用者回報的資訊錯誤 */
@Entity
@Table(name = "feedback")
public class Feedback {
    public enum Page { SYMPTOM, RESOURCE, OTHER }
    public enum Category { WRONG, OUTDATED, LINK, OTHER }
    public enum Status { NEW, IN_PROGRESS, RESOLVED, REJECTED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Page page;
    @Column(name = "target_code", length = 60)
    private String targetCode;
    @Column(name = "target_name", length = 100)
    private String targetName;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Category category;
    @Column(nullable = false, length = 1000)
    private String message;
    @Column(name = "source_url", length = 500)
    private String sourceUrl;
    @Column(length = 100)
    private String contact;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.NEW;
    @Column(name = "admin_note", length = 500)
    private String adminNote;
    @Column(name = "handled_by", length = 50)
    private String handledBy;
    @Column(name = "handled_at")
    private Instant handledAt;
    @Column(name = "ip_hash", length = 64)
    private String ipHash;
    @Version
    private long version;
    @Embedded
    private AiResult ai;   // 分類模型的判斷；模型沒放時為 null

    protected Feedback() {}

    public Feedback(Page page, String targetCode, String targetName, Category category,
                    String message, String sourceUrl, String contact, String ipHash) {
        this.createdAt = Instant.now();
        this.page = page;
        this.targetCode = targetCode;
        this.targetName = targetName;
        this.category = category;
        this.message = message;
        this.sourceUrl = sourceUrl;
        this.contact = contact;
        this.ipHash = ipHash;
    }

    public void handle(Status status, String note, String user) {
        this.status = status;
        this.adminNote = note;
        this.handledBy = user;
        this.handledAt = Instant.now();
    }

    public Long getId() { return id; }
    public Instant getCreatedAt() { return createdAt; }
    public Page getPage() { return page; }
    public String getTargetCode() { return targetCode; }
    public String getTargetName() { return targetName; }
    public Category getCategory() { return category; }
    public String getMessage() { return message; }
    public String getSourceUrl() { return sourceUrl; }
    public String getContact() { return contact; }
    public Status getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public String getHandledBy() { return handledBy; }
    public Instant getHandledAt() { return handledAt; }
    public long getVersion() { return version; }
    public AiResult getAi() { return ai; }
    public void applyClassification(Classification c) { this.ai = new AiResult(c); }
    // ipHash 不提供 getter：不會出現在 API 回應裡
}
