package com.babysymptom.knowledge;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** 衛教知識庫：投稿只進草稿、發布前要審閱者、只有已發布的會公開 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:knowledge;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class KnowledgeApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private static final String SUBMISSION = """
        {"role":"MEDICAL","authorName":"王護理師","title":"新生兒洗澡水溫",
         "body":"洗澡水溫約 37 到 40 度，先用手肘內側試溫，洗澡時間不要太長。","topicCode":"skin",
         "sourceUrl":"https://www.hpa.gov.tw/"}""";

    @Test
    void submissionStaysDraftUntilReviewedAndPublished() throws Exception {
        mvc.perform(post("/api/knowledge/submissions").contentType(MediaType.APPLICATION_JSON).content(SUBMISSION))
           .andExpect(status().isAccepted());

        // 投稿後前台還看不到
        mvc.perform(get("/api/knowledge").param("topic", "skin"))
           .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        // 管理員看得到草稿
        String list = mvc.perform(get("/api/admin/knowledge").param("status", "DRAFT").with(user("admin").roles("ADMIN")))
           .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode draft = json.readTree(list).get(0);
        long id = draft.get("id").asLong();
        long version = draft.get("version").asLong();

        // 沒填審閱者不能發布
        String publishNoReviewer = """
            {"title":"新生兒洗澡水溫","body":"洗澡水溫約 37 到 40 度。","topicCode":"skin","status":"PUBLISHED","version":%d}""".formatted(version);
        mvc.perform(put("/api/admin/knowledge/" + id).with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(publishNoReviewer))
           .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.reviewedBy").exists());

        String publish = """
            {"title":"新生兒洗澡水溫","body":"洗澡水溫約 37 到 40 度。","topicCode":"skin","status":"PUBLISHED",
             "reviewedBy":"李醫師","reviewedAt":"2026-12-15","adminNote":"內部備註","version":%d}""".formatted(version);
        mvc.perform(put("/api/admin/knowledge/" + id).with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(publish))
           .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PUBLISHED"));

        // 發布後前台看得到，但看不到審閱備註
        mvc.perform(get("/api/knowledge").param("topic", "skin"))
           .andExpect(jsonPath("$.length()").value(1))
           .andExpect(jsonPath("$[0].reviewedBy").value("李醫師"))
           .andExpect(jsonPath("$[0].adminNote").doesNotExist());

        // 舊版本號再存一次會衝突
        mvc.perform(put("/api/admin/knowledge/" + id).with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(publish))
           .andExpect(status().isConflict());
    }

    @Test
    void submissionCannotClaimAdminRole() throws Exception {
        mvc.perform(post("/api/knowledge/submissions").contentType(MediaType.APPLICATION_JSON)
                .content(SUBMISSION.replace("\"MEDICAL\"", "\"ADMIN\"")))
           .andExpect(status().isBadRequest());
    }

    @Test
    void adminApiNeedsLogin() throws Exception {
        mvc.perform(get("/api/admin/knowledge")).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void invalidSubmissionIsRejected() throws Exception {
        mvc.perform(post("/api/knowledge/submissions").contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"PARENT\",\"title\":\"短\",\"body\":\"太短\",\"sourceUrl\":\"javascript:alert(1)\"}"))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.errors.body").exists())
           .andExpect(jsonPath("$.errors.sourceUrl").exists());
    }
}
