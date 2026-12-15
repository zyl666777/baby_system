package com.babysymptom.feedback;

import com.babysymptom.audit.AuditService;
import com.babysymptom.classify.ContentClassifier;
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
public class FeedbackService {
    /** 同一個來源 10 分鐘內最多 5 筆，擋洗版 */
    private static final int LIMIT = 5;
    private static final Duration WINDOW = Duration.ofMinutes(10);

    private final FeedbackRepository repo;
    private final AuditService audit;
    private final LineNotifier line;
    private final ContentClassifier classifier;
    private final String salt;
    private final Map<String, Deque<Instant>> recent = new ConcurrentHashMap<>();

    public FeedbackService(FeedbackRepository repo, AuditService audit, LineNotifier line, ContentClassifier classifier,
                           @Value("${app.feedback.ip-salt}") String salt) {
        this.repo = repo;
        this.audit = audit;
        this.line = line;
        this.classifier = classifier;
        this.salt = salt;
    }

    /** @return 存好的 id；蜜罐欄位有填時回傳 null（假裝成功，不存） */
    @Transactional
    public Long submit(FeedbackRequest req, String ip) {
        if (req.website() != null && !req.website().isBlank()) return null;
        String ipHash = hash(ip);
        checkRate(ipHash);
        Feedback saved = repo.save(new Feedback(req.page(), blankToNull(req.targetCode()), blankToNull(req.targetName()),
                req.category(), req.message().strip(), blankToNull(req.sourceUrl()), blankToNull(req.contact()), ipHash));
        classifier.classify(saved.getMessage()).ifPresent(saved::applyClassification); // 只給管理員排序參考
        line.notifyNew(saved);
        return saved.getId();
    }

    @Transactional(readOnly = true)
    public List<Feedback> list(Feedback.Status status) {
        return status == null ? repo.findTop200ByOrderByCreatedAtDesc() : repo.findTop200ByStatusOrderByCreatedAtDesc(status);
    }

    @Transactional(readOnly = true)
    public long countNew() { return repo.countByStatus(Feedback.Status.NEW); }

    @Transactional
    public Feedback handle(Long id, Feedback.Status status, String note, long version) {
        Feedback f = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "找不到這筆回報"));
        if (f.getVersion() != version) {
            throw new ApiException(HttpStatus.CONFLICT, "這筆回報剛被其他人處理過，請重新整理");
        }
        f.handle(status, blankToNull(note), AuditService.currentUser());
        audit.record("FEEDBACK", "#" + id, status + (note == null || note.isBlank() ? "" : "：" + note));
        return f;
    }

    private void checkRate(String key) {
        Instant now = Instant.now();
        Deque<Instant> q = recent.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst().isBefore(now.minus(WINDOW))) q.pollFirst();
            if (q.size() >= LIMIT) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "送出太頻繁，請稍後再試");
            }
            q.addLast(now);
        }
        // 偶爾清掉已經沒有紀錄的來源，避免 Map 一直變大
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
