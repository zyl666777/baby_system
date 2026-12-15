package com.babysymptom.classify;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** 投稿時會呼叫分類器，結果只出現在管理 API，不出現在公開 API */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:classify;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class ClassifierHookTest {
    @Autowired MockMvc mvc;
    @MockitoBean ContentClassifier classifier;

    @Test
    void feedbackGetsClassified() throws Exception {
        when(classifier.classify(anyString())).thenReturn(Optional.of(new Classification("SPAM", 0.93, "OTHER", "test-v1")));
        mvc.perform(post("/api/feedback").contentType(MediaType.APPLICATION_JSON)
                .content("{\"page\":\"OTHER\",\"category\":\"OTHER\",\"message\":\"便宜代購請加 LINE\"}"))
           .andExpect(status().isAccepted());
        mvc.perform(get("/api/admin/feedback").with(user("admin").roles("ADMIN")))
           .andExpect(jsonPath("$[0].ai.spamLabel").value("SPAM"))
           .andExpect(jsonPath("$[0].ai.spamScore").value(0.93))
           .andExpect(jsonPath("$[0].ai.model").value("test-v1"));
    }

    @Test
    void submissionStillSavedWhenClassifierIsOff() throws Exception {
        when(classifier.classify(anyString())).thenReturn(Optional.empty());
        mvc.perform(post("/api/knowledge/submissions").contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"PARENT\",\"title\":\"拍嗝\",\"body\":\"餵奶後直立抱著輕拍背部，可以減少溢奶的情況。\"}"))
           .andExpect(status().isAccepted());
        mvc.perform(get("/api/admin/knowledge").with(user("admin").roles("ADMIN")))
           .andExpect(jsonPath("$[0].title").value("拍嗝"))
           .andExpect(jsonPath("$[0].ai").doesNotExist());
    }
}
