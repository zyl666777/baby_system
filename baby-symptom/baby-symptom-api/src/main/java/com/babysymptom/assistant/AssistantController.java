package com.babysymptom.assistant;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AssistantController {
    private final AssistantService service;

    public AssistantController(AssistantService service) { this.service = service; }

    record ReadRequest(
            @NotBlank(message = "請輸入問題") @Size(max = 200, message = "問題請在 200 字以內") String question,
            @Size(max = 40, message = "格式錯誤") String previousArticle) {}

    /** 判讀一句話在問什麼。沒開啟、額度用完或模型失敗時回 503／429，前台會改用規則版 */
    @PostMapping("/api/assistant/read")
    public QuestionReading read(@Valid @RequestBody ReadRequest req, HttpServletRequest http) {
        return service.read(req.question(), req.previousArticle(), http.getRemoteAddr());
    }
}
