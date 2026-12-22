package com.babysymptom.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

/**
 * Azure App Service 傳來的使用者 IP 會帶連接埠（例如 203.0.113.5:54321），而且每次連線都不同。
 * 不去掉的話，同一個人每次看起來都像新的來源，頻率限制會失效。
 * 要排在 Spring Security 前面，登入稽核紀錄才會拿到處理過的 IP。
 */
@Component
@Profile("azure")
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ForwardedPortFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String ip = stripPort(req.getRemoteAddr());
        chain.doFilter(new HttpServletRequestWrapper(req) {
            @Override
            public String getRemoteAddr() { return ip; }
        }, res);
    }

    static String stripPort(String addr) {
        if (addr == null) return null;
        if (addr.startsWith("[")) {                       // [2001:db8::1]:54321
            int end = addr.indexOf(']');
            return end > 0 ? addr.substring(1, end) : addr;
        }
        int colon = addr.indexOf(':');                    // 只有一個冒號才是 IPv4:埠；沒有括號的 IPv6 不動
        return colon > 0 && colon == addr.lastIndexOf(':') ? addr.substring(0, colon) : addr;
    }
}
