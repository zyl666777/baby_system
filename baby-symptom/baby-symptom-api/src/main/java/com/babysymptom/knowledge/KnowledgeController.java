package com.babysymptom.knowledge;

import com.babysymptom.domain.ContentStatus;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
public class KnowledgeController {
    private final KnowledgeService service;

    public KnowledgeController(KnowledgeService service) { this.service = service; }

    // ---------- 公開 ----------

    /** 前台讀取已發布的衛教知識，?topic=jaundice 只取某個主題 */
    @GetMapping("/api/knowledge")
    public List<KnowledgeDtos.PublicArticle> published(@RequestParam(required = false) String topic) {
        return service.published(topic);
    }

    /** 家長或醫護投稿（不需登入），一律先成為草稿 */
    @PostMapping("/api/knowledge/submissions")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, String> submit(@Valid @RequestBody KnowledgeDtos.Submission req, HttpServletRequest http) {
        service.submit(req, http.getRemoteAddr());
        return Map.of("message", "已收到，審閱通過後會出現在網站上，謝謝你的分享");
    }

    // ---------- 管理（/api/admin/** 需要 ADMIN，設定在 SecurityConfig） ----------

    @GetMapping("/api/admin/knowledge")
    public List<KnowledgeArticle> list(@RequestParam(required = false) ContentStatus status) {
        return service.list(status);
    }

    @GetMapping("/api/admin/knowledge/count")
    public Map<String, Long> count() { return Map.of("draft", service.countDrafts()); }

    @PostMapping("/api/admin/knowledge")
    @ResponseStatus(HttpStatus.CREATED)
    public KnowledgeArticle create(@Valid @RequestBody KnowledgeDtos.AdminRequest req) { return service.create(req); }

    @PutMapping("/api/admin/knowledge/{id}")
    public KnowledgeArticle update(@PathVariable Long id, @Valid @RequestBody KnowledgeDtos.AdminRequest req) {
        return service.update(id, req);
    }
}
