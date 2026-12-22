package com.babysymptom.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Azure 設定檔：H2 主控台關閉後網站仍正常、IP 去掉連接埠。資料庫用 H2 代替，不需要連到 Azure */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("azure")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:azure;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.locations=classpath:db/migration",
        "ADMIN_PASSWORD=test-only",
        "FEEDBACK_IP_SALT=test-only"})
class AzureProfileTest {
    @Autowired MockMvc mvc;

    @Test
    void publicApiWorksWithoutH2Console() throws Exception {
        mvc.perform(get("/api/symptoms")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(19));
    }

    @Test
    void rateLimitIgnoresPort() throws Exception {
        for (int i = 0; i < 6; i++) {
            String addr = "203.0.113.5:" + (50000 + i); // 同一個 IP、每次不同埠
            mvc.perform(post("/api/feedback").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"page\":\"OTHER\",\"category\":\"OTHER\",\"message\":\"測試頻率限制\"}")
                    .with(r -> { r.setRemoteAddr(addr); return r; }))
               .andExpect(i < 5 ? status().isAccepted() : status().isTooManyRequests());
        }
    }

    @Test
    void stripsPortOnly() {
        assertEquals("203.0.113.5", ForwardedPortFilter.stripPort("203.0.113.5:54321"));
        assertEquals("203.0.113.5", ForwardedPortFilter.stripPort("203.0.113.5"));
        assertEquals("2001:db8::1", ForwardedPortFilter.stripPort("[2001:db8::1]:443"));
        assertEquals("2001:db8::1", ForwardedPortFilter.stripPort("2001:db8::1"));
    }

    /** 新增資料表版本時，H2 和 Azure SQL 兩個資料夾都要加 */
    @Test
    void bothDatabasesHaveSameMigrations() throws IOException {
        assertEquals(names("db/migration"), names("db/sqlserver"));
    }

    private static List<String> names(String dir) throws IOException {
        Resource[] files = new PathMatchingResourcePatternResolver().getResources("classpath:" + dir + "/V*.sql");
        return Arrays.stream(files).map(Resource::getFilename).sorted().toList();
    }
}
