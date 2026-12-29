package com.babysymptom.assistant;

import com.babysymptom.assistant.QuestionReading.Intent;
import com.babysymptom.web.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/** 早產兒衛教助理：次數限制、呼叫模型、檢查結果。問題不存資料庫，也不寫進日誌 */
@Service
public class AssistantService {
    private static final Logger log = LoggerFactory.getLogger(AssistantService.class);
    private static final Duration WINDOW = Duration.ofMinutes(10);
    private static final ZoneId ZONE = ZoneId.of("Asia/Taipei");

    private final Optional<QuestionReader> reader;
    private final GuideArticles guide;
    private final int perIpLimit;
    private final int dailyLimit;
    private final Map<String, Deque<Instant>> recent = new HashMap<>();
    private LocalDate countedDay;
    private int countToday;

    public AssistantService(ObjectProvider<QuestionReader> reader, GuideArticles guide,
                            @Value("${app.assistant.per-ip-limit}") int perIpLimit,
                            @Value("${app.assistant.daily-limit}") int dailyLimit) {
        this.reader = Optional.ofNullable(reader.getIfAvailable());
        this.guide = guide;
        this.perIpLimit = perIpLimit;
        this.dailyLimit = dailyLimit;
    }

    public QuestionReading read(String question, String previousArticle, String ip) {
        QuestionReader r = reader.orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "助理的語言模型沒有開啟"));
        LocalDate today = LocalDate.now(ZONE);
        checkLimits(ip, today);
        try {
            return clean(r.read(question.strip(), guide.contains(previousArticle) ? previousArticle : null, today));
        } catch (QuestionReader.ReadFailedException e) {
            log.warn("助理判讀失敗：{}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "助理暫時無法判讀");
        }
    }

    /** 模型的輸出也要檢查：不存在的文章不能傳給前台 */
    private QuestionReading clean(QuestionReading r) {
        Optional<String> article = r.articleId().filter(guide::contains);
        Intent intent = r.intent() == Intent.ANSWER && article.isEmpty() ? Intent.UNKNOWN : r.intent();
        return new QuestionReading(intent, article, r.stage().filter(s -> s >= 1 && s <= 5), r.birthDate(), r.dueDate(),
                r.gestationWeeks(), r.gestationDays());
    }

    private synchronized void checkLimits(String ip, LocalDate today) {
        if (!today.equals(countedDay)) {
            countedDay = today;
            countToday = 0;
        }
        if (countToday >= dailyLimit) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "今天的使用次數已滿");
        Instant cutoff = Instant.now().minus(WINDOW);
        recent.values().forEach(q -> { while (!q.isEmpty() && q.peekFirst().isBefore(cutoff)) q.pollFirst(); });
        recent.values().removeIf(Deque::isEmpty);
        Deque<Instant> mine = recent.computeIfAbsent(ip, k -> new ArrayDeque<>());
        if (mine.size() >= perIpLimit) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "問得太頻繁，請稍後再試");
        mine.addLast(Instant.now());
        countToday++;
    }
}
