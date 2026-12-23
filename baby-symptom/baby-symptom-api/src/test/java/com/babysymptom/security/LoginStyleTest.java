package com.babysymptom.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** 登入頁使用網站配色；升級 Spring Security 後若內建登入頁改了樣式路徑，這裡會失敗提醒 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:loginstyle;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
class LoginStyleTest {
    @Autowired MockMvc mvc;

    @Test
    void loginPageUsesSiteColors() throws Exception {
        mvc.perform(get("/login")).andExpect(status().isOk())
           .andExpect(content().string(containsString("/default-ui.css")));
        mvc.perform(get("/default-ui.css")).andExpect(status().isOk())
           .andExpect(content().contentTypeCompatibleWith("text/css"))
           .andExpect(content().string(containsString("#39745A")));
    }
}
