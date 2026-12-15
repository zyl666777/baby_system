package com.babysymptom.feedback;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
public class FeedbackController {
    private final FeedbackService service;

    public FeedbackController(FeedbackService service) { this.service = service; }

    /** 公開：前台送出回報（不需登入） */
    @PostMapping("/api/feedback")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, String> submit(@Valid @RequestBody FeedbackRequest req, HttpServletRequest http) {
        service.submit(req, http.getRemoteAddr());
        return Map.of("message", "已收到，謝謝你的回報");
    }

    // ---------- 管理（/api/admin/** 需要 ADMIN，設定在 SecurityConfig） ----------

    @GetMapping("/api/admin/feedback")
    public List<Feedback> list(@RequestParam(required = false) Feedback.Status status) {
        return service.list(status);
    }

    @GetMapping("/api/admin/feedback/count")
    public Map<String, Long> count() { return Map.of("new", service.countNew()); }

    public record HandleRequest(@NotNull(message = "請選狀態") Feedback.Status status,
                                @Size(max = 500, message = "處理說明請在 500 字以內") String note,
                                @NotNull Long version) {}

    @PatchMapping("/api/admin/feedback/{id}")
    public Feedback handle(@PathVariable Long id, @Valid @RequestBody HandleRequest req) {
        return service.handle(id, req.status(), req.note(), req.version());
    }
}
