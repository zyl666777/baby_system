package com.babysymptom.feedback;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * 有新回報時，用 LINE 官方帳號（Messaging API）推播給管理員。
 * LINE Notify 已於 2025 年停止服務，所以改用 Messaging API 的 push message。
 * 沒設定 LINE_CHANNEL_TOKEN／LINE_ADMIN_USER_ID 時不會推播，其他功能照常。
 * 注意：push 會算進官方帳號每月的免費訊息則數。
 */
@Component
public class LineNotifier {
    private static final Logger log = LoggerFactory.getLogger(LineNotifier.class);
    private final String token;
    private final String to;
    private final RestClient client;

    public LineNotifier(@Value("${app.line.channel-token:}") String token,
                        @Value("${app.line.admin-user-id:}") String to) {
        this.token = token;
        this.to = to;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.client = RestClient.builder().baseUrl("https://api.line.me").requestFactory(factory).build();
    }

    public boolean enabled() { return !token.isBlank() && !to.isBlank(); }

    /** 背景送出，失敗只記 log，不影響使用者送出回報 */
    public void notifyNew(Feedback f) {
        if (!enabled()) return;
        String text = "【寶寶症狀網站】新的資訊回報 #" + f.getId() + "\n"
                + "項目：" + (f.getTargetName() == null ? "（未指定）" : f.getTargetName()) + "\n"
                + "類型：" + f.getCategory() + "\n"
                + "內容：" + abbreviate(f.getMessage(), 120) + "\n"
                + "請到管理後台處理。";
        CompletableFuture.runAsync(() -> {
            try {
                client.post().uri("/v2/bot/message/push")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("to", to, "messages", List.of(Map.of("type", "text", "text", text))))
                        .retrieve().toBodilessEntity();
            } catch (Exception e) {
                log.warn("LINE 推播失敗：{}", e.getMessage());
            }
        });
    }

    private static String abbreviate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max) + "…";
    }
}
