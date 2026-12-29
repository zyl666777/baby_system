package com.babysymptom.assistant;

import com.babysymptom.assistant.QuestionReading.Intent;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** 不會呼叫真的 Claude API：模型用假的，只測次數限制、結果檢查和失敗時的回應 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:assistant;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "app.assistant.per-ip-limit=2",
        "app.cors.allowed-origins=https://example.test"})
class AssistantApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean QuestionReader reader;
    @MockitoBean GuideArticles guide;

    private ResultActions ask(String ip, String question) throws Exception {
        return mvc.perform(post("/api/assistant/read").contentType(MediaType.APPLICATION_JSON)
                .header("Origin", "https://example.test")
                .with(r -> { r.setRemoteAddr(ip); return r; })
                .content("{\"question\":\"" + question + "\"}"));
    }

    private static QuestionReading reading(Intent intent, String article) {
        return new QuestionReading(intent, Optional.ofNullable(article), Optional.empty(), Optional.empty(),
                Optional.empty(), Optional.empty(), Optional.empty());
    }

    @Test
    void returnsArticleWithoutLogin() throws Exception {
        when(guide.contains("rop-what")).thenReturn(true);
        when(reader.read(anyString(), isNull(), any())).thenReturn(reading(Intent.ANSWER, "rop-what"));
        ask("10.0.0.1", "ROP是啥").andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://example.test"))
                .andExpect(jsonPath("$.intent").value("ANSWER"))
                .andExpect(jsonPath("$.articleId").value("rop-what"));
    }

    @Test
    void inventedArticleBecomesUnknown() throws Exception {
        when(reader.read(anyString(), isNull(), any())).thenReturn(reading(Intent.ANSWER, "made-up"));
        ask("10.0.0.2", "隨便問").andExpect(jsonPath("$.intent").value("UNKNOWN"))
                .andExpect(jsonPath("$.articleId").doesNotExist());
    }

    @Test
    void modelFailureReturns503() throws Exception {
        when(reader.read(anyString(), isNull(), any())).thenThrow(new QuestionReader.ReadFailedException("測試"));
        ask("10.0.0.3", "ROP是啥").andExpect(status().isServiceUnavailable());
    }

    @Test
    void limitsRequestsPerSource() throws Exception {
        when(reader.read(anyString(), isNull(), any())).thenReturn(reading(Intent.UNKNOWN, null));
        ask("10.0.0.4", "一").andExpect(status().isOk());
        ask("10.0.0.4", "二").andExpect(status().isOk());
        ask("10.0.0.4", "三").andExpect(status().isTooManyRequests());
    }

    @Test
    void rejectsLongQuestions() throws Exception {
        ask("10.0.0.5", "問".repeat(201)).andExpect(status().isBadRequest());
    }
}
