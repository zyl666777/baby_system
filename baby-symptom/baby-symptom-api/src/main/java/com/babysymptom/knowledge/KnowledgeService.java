package com.babysymptom.knowledge;

import com.babysymptom.audit.AuditService;
import com.babysymptom.classify.ContentClassifier;
import com.babysymptom.domain.ContentStatus;
import com.babysymptom.web.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class KnowledgeService {
    /** 同一個來源 1 小時內最多投稿 3 篇，擋洗版 */
    private static final int LIMIT = 3;
    private static final Duration WINDOW = Duration.ofHours(1);

    private final KnowledgeRepository repo;
    private final AuditService audit;
    private final ContentClassifier classifier;
    private final String salt;
    private final Map<String, Deque<Instant>> recent = new ConcurrentHashMap<>();

    public KnowledgeService(KnowledgeRepository repo, AuditService audit, ContentClassifier classifier,
                            @Value("${app.feedback.ip-salt}") String salt) {
        this.repo = repo;
        this.audit = audit;
        this.classifier = classifier;
        this.salt = salt;
    }

    // ---------- 前台 ----------

    /** 投稿一律存成草稿，等管理員審閱。蜜罐欄位有填時回傳 null（假裝成功，不存）。 */
    @Transactional
    public Long submit(KnowledgeDtos.Submission req, String ip) {
        if (req.website() != null && !req.website().isBlank()) return null;
        if (req.role() == KnowledgeArticle.AuthorRole.ADMIN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "role", "身分只能選家長或醫護人員");
        }
        String ipHash = hash(ip);
        checkRate(ipHash);
        KnowledgeArticle a = new KnowledgeArticle(req.role(), blankToNull(req.authorName()), ipHash, "public");
        a.setContent(req.title().strip(), req.body().strip(), blankToNull(req.topicCode()), blankToNull(req.sourceUrl()));
        a = repo.save(a);
        classifier.classify(a.getTitle() + "\n" + a.getBody()).ifPresent(a::applyClassification); // 只給管理員排序參考
        return a.getId();
    }

    /** 已發布的文章；topic 有值時只回傳該主題 */
    @Transactional(readOnly = true)
    public List<KnowledgeDtos.PublicArticle> published(String topic) {
        List<KnowledgeArticle> list = topic == null || topic.isBlank()
                ? repo.findByStatusOrderByUpdatedAtDesc(ContentStatus.PUBLISHED)
                : repo.findByStatusAndTopicCodeOrderByUpdatedAtDesc(ContentStatus.PUBLISHED, topic.strip());
        return list.stream().map(KnowledgeDtos.PublicArticle::of).toList();
    }

    // ---------- 管理 ----------

    @Transactional(readOnly = true)
    public List<KnowledgeArticle> list(ContentStatus status) {
        return status == null ? repo.findTop200ByOrderByUpdatedAtDesc() : repo.findTop200ByStatusOrderByUpdatedAtDesc(status);
    }

    @Transactional(readOnly = true)
    public long countDrafts() { return repo.countByStatus(ContentStatus.DRAFT); }

    @Transactional
    public KnowledgeArticle create(KnowledgeDtos.AdminRequest req) {
        String user = AuditService.currentUser();
        KnowledgeArticle a = new KnowledgeArticle(KnowledgeArticle.AuthorRole.ADMIN, null, null, user);
        apply(a, req, user);
        a = repo.save(a);
        audit.record("KNOWLEDGE", "#" + a.getId(), "新增：" + a.getTitle() + "（" + a.getStatus() + "）");
        return a;
    }

    @Transactional
    public KnowledgeArticle update(Long id, KnowledgeDtos.AdminRequest req) {
        KnowledgeArticle a = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "找不到這篇文章"));
        if (req.version() == null || a.getVersion() != req.version()) {
            throw new ApiException(HttpStatus.CONFLICT, "這篇文章剛被其他人修改過，請重新整理");
        }
        ContentStatus before = a.getStatus();
        apply(a, req, AuditService.currentUser());
        audit.record("KNOWLEDGE", "#" + id, "修改：" + a.getTitle() + (before == a.getStatus() ? "" : "（" + before + " → " + a.getStatus() + "）"));
        return a;
    }

    private void apply(KnowledgeArticle a, KnowledgeDtos.AdminRequest req, String user) {
        if (req.status() == ContentStatus.PUBLISHED && blankToNull(req.reviewedBy()) == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "reviewedBy", "發布前請填審閱者");
        }
        a.setContent(req.title().strip(), req.body().strip(), blankToNull(req.topicCode()), blankToNull(req.sourceUrl()));
        a.review(req.status(), blankToNull(req.reviewedBy()), req.reviewedAt(), blankToNull(req.adminNote()), user);
    }

    // ---------- 工具 ----------

    private void checkRate(String key) {
        Instant now = Instant.now();
        Deque<Instant> q = recent.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst().isBefore(now.minus(WINDOW))) q.pollFirst();
            if (q.size() >= LIMIT) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "投稿太頻繁，請稍後再試");
            q.addLast(now);
        }
        if (recent.size() > 10_000) recent.entrySet().removeIf(e -> e.getValue().isEmpty());
    }

    private String hash(String ip) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest((salt + "|" + ip).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(d);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
