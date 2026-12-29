package com.babysymptom.assistant;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;

/** 助理能回答的文章，由前端專案的 scripts/export-assistant-guide.mjs 匯出 */
@Component
public class GuideArticles {
    public record Article(String id, String title, String text) {}

    private final List<Article> articles;

    public GuideArticles(ObjectMapper json) throws IOException {
        try (InputStream in = new ClassPathResource("assistant/articles.json").getInputStream()) {
            articles = json.readValue(in, new TypeReference<>() {});
        }
    }

    public List<Article> all() { return articles; }

    public boolean contains(String id) { return articles.stream().anyMatch(a -> a.id().equals(id)); }
}
