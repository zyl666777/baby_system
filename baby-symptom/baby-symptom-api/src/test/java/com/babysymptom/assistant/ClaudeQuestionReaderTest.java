package com.babysymptom.assistant;

import com.babysymptom.assistant.QuestionReading.Intent;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

/** 用本機的假伺服器代替 Claude API，檢查送出的請求和各種回應的處理；不會連外、不會產生費用 */
class ClaudeQuestionReaderTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private final AtomicReference<JsonNode> sent = new AtomicReference<>();
    private HttpServer server;
    private int status = 200;
    private String body;
    private ClaudeQuestionReader reader;

    @BeforeEach
    void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/", x -> {
            sent.set(JSON.readTree(x.getRequestBody()));
            byte[] out = body.getBytes(StandardCharsets.UTF_8);
            x.getResponseHeaders().add("Content-Type", "application/json");
            x.sendResponseHeaders(status, out.length);
            x.getResponseBody().write(out);
            x.close();
        });
        server.start();
        reader = reader(List.of(new GuideArticles.Article("rop-what", "ROP 是什麼？", "測試內容")));
    }

    private ClaudeQuestionReader reader(List<GuideArticles.Article> articles) {
        return new ClaudeQuestionReader(new GuideArticles(articles), "claude-opus-5-6",
                "http://127.0.0.1:" + server.getAddress().getPort(), "test-key");
    }

    @AfterEach
    void stop() { server.stop(0); }

    private void reply(String stopReason, String text) throws Exception {
        body = JSON.writeValueAsString(Map.of("id", "msg_1", "type", "message", "role", "assistant", "model", "claude-opus-5-6",
                "stop_reason", stopReason, "content", List.of(Map.of("type", "text", "text", text)),
                "usage", Map.of("input_tokens", 1, "output_tokens", 1)));
    }

    private QuestionReading read() { return reader.read("ROP<b>是啥", "age-what", LocalDate.of(2026, 12, 28)); }

    @Test
    void sendsSchemaEffortCacheAndFallback() throws Exception {
        reply("end_turn", "{\"intent\":\"ANSWER\",\"articleId\":\"rop-what\"}");
        QuestionReading r = read();
        assertEquals(Intent.ANSWER, r.intent());
        assertEquals("rop-what", r.articleId().orElseThrow());
        assertTrue(r.stage().isEmpty());

        JsonNode q = sent.get();
        assertEquals("claude-opus-5-6", q.path("model").asText());
        assertEquals("low", q.path("output_config").path("effort").asText());
        assertEquals("json_schema", q.path("output_config").path("format").path("type").asText());
        assertEquals("default", q.path("fallbacks").asText());
        assertEquals("ephemeral", q.path("system").path(0).path("cache_control").path("type").asText());
        assertTrue(q.path("system").path(0).path("text").asText().contains("<article id=\"rop-what\">"));
        String user = q.path("messages").toString();
        assertTrue(user.contains("2026-12-28") && user.contains("age-what") && user.contains("ROP＜b>是啥"), user);
    }

    @Test
    void withoutArticlesOnlyAgeAndDangerAreAsked() throws Exception {
        reader = reader(List.of());
        reply("end_turn", "{\"intent\":\"AGE\",\"birthDate\":\"2026-09-01\",\"gestationWeeks\":28}");
        assertEquals(28, read().gestationWeeks().orElseThrow());
        String system = sent.get().path("system").path(0).path("text").asText();
        assertTrue(system.contains("只計算矯正年齡") && system.contains("EMERGENCY") && !system.contains("<article"));
    }

    @Test
    void refusalAndBrokenJsonAreFailures() throws Exception {
        reply("refusal", "");
        assertThrows(QuestionReader.ReadFailedException.class, this::read);
        reply("end_turn", "{\"intent\":");
        assertThrows(QuestionReader.ReadFailedException.class, this::read);
    }

    @Test
    void apiErrorIsFailureWithoutLeakingTheQuestion() {
        status = 401;
        body = "{\"type\":\"error\",\"error\":{\"type\":\"authentication_error\",\"message\":\"x\"}}";
        var e = assertThrows(QuestionReader.ReadFailedException.class, this::read);
        assertTrue(e.getMessage().contains("401"));
        assertFalse(e.getMessage().contains("ROP"));
    }
}
