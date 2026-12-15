package com.babysymptom.knowledge;

import com.babysymptom.domain.ContentStatus;
import com.babysymptom.classify.AiResult;
import com.babysymptom.classify.Classification;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

/** 衛教知識文章：家長或醫護投稿，管理員審閱後發布 */
@Entity
@Table(name = "knowledge_article")
public class KnowledgeArticle {
    public enum AuthorRole { PARENT, MEDICAL, ADMIN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 100)
    private String title;
    @Column(nullable = false, length = 3000)
    private String body;
    @Column(name = "topic_code", length = 60)
    private String topicCode;
    @Column(name = "source_url", length = 500)
    private String sourceUrl;
    @Enumerated(EnumType.STRING)
    @Column(name = "author_role", nullable = false, length = 20)
    private AuthorRole authorRole;
    @Column(name = "author_name", length = 50)
    private String authorName;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContentStatus status = ContentStatus.DRAFT;
    @Column(name = "reviewed_by", length = 50)
    private String reviewedBy;
    @Column(name = "reviewed_at")
    private LocalDate reviewedAt;
    @Column(name = "admin_note", length = 500)
    private String adminNote;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @Column(name = "updated_by", nullable = false, length = 50)
    private String updatedBy;
    @Column(name = "ip_hash", length = 64)
    private String ipHash;
    @Version
    private long version;
    @Embedded
    private AiResult ai;   // 分類模型的判斷；模型沒放時為 null

    protected KnowledgeArticle() {}

    /** 新文章一律從草稿開始 */
    public KnowledgeArticle(AuthorRole role, String authorName, String ipHash, String user) {
        this.authorRole = role;
        this.authorName = authorName;
        this.ipHash = ipHash;
        this.createdAt = Instant.now();
        touch(user);
    }

    public void setContent(String title, String body, String topicCode, String sourceUrl) {
        this.title = title;
        this.body = body;
        this.topicCode = topicCode;
        this.sourceUrl = sourceUrl;
    }

    public void review(ContentStatus status, String reviewedBy, LocalDate reviewedAt, String adminNote, String user) {
        this.status = status;
        this.reviewedBy = reviewedBy;
        this.reviewedAt = reviewedAt;
        this.adminNote = adminNote;
        touch(user);
    }

    public void touch(String user) {
        this.updatedAt = Instant.now();
        this.updatedBy = user;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getBody() { return body; }
    public String getTopicCode() { return topicCode; }
    public String getSourceUrl() { return sourceUrl; }
    public AuthorRole getAuthorRole() { return authorRole; }
    public String getAuthorName() { return authorName; }
    public ContentStatus getStatus() { return status; }
    public String getReviewedBy() { return reviewedBy; }
    public LocalDate getReviewedAt() { return reviewedAt; }
    public String getAdminNote() { return adminNote; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getUpdatedBy() { return updatedBy; }
    public long getVersion() { return version; }
    public AiResult getAi() { return ai; }
    public void applyClassification(Classification c) { this.ai = new AiResult(c); }
    // ipHash 不提供 getter：不會出現在 API 回應裡
}
