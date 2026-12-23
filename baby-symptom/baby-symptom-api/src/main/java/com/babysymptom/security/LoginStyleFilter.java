package com.babysymptom.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * 登入頁用網站的配色。登入頁是 Spring Security 內建的，樣式固定讀 /default-ui.css，
 * 這裡在內建樣式送出之前改送 resources/login.css；登入表單、CSRF 與驗證流程都不變。
 */
class LoginStyleFilter extends OncePerRequestFilter {
    private static final String PATH = "/default-ui.css";
    private final byte[] css;

    LoginStyleFilter() throws IOException {
        css = new ClassPathResource("login.css").getContentAsByteArray();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        return !"GET".equals(req.getMethod()) || !(req.getContextPath() + PATH).equals(req.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        res.setContentType("text/css");
        res.setCharacterEncoding(StandardCharsets.UTF_8.name());
        res.setContentLength(css.length);
        res.getOutputStream().write(css);
    }
}
