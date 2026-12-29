package com.babysymptom.assistant;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import java.util.Optional;

/**
 * Claude 對一句話的判讀結果。只有「在問哪一題」和「提到哪些數字」，沒有任何要顯示給家長的文字：
 * 畫面上的答案一律由前端引用 preemieGuide.js 的原文，所以模型沒有機會自己編內容。
 */
public record QuestionReading(
        @JsonPropertyDescription("這句話屬於哪一類") Intent intent,
        @JsonPropertyDescription("intent 是 ANSWER 或 JUDGE 時，最能回答的文章 id；沒有合適的就不填") Optional<String> articleId,
        @JsonPropertyDescription("提到 ROP 第幾期（1 到 5）") Optional<Integer> stage,
        @JsonPropertyDescription("寶寶的出生日期，YYYY-MM-DD；沒說清楚就不填") Optional<String> birthDate,
        @JsonPropertyDescription("預產期，YYYY-MM-DD；沒說清楚就不填") Optional<String> dueDate,
        @JsonPropertyDescription("出生時的懷孕週數") Optional<Integer> gestationWeeks,
        @JsonPropertyDescription("出生時的懷孕週數，零頭的天數（0 到 6）") Optional<Integer> gestationDays) {

    public enum Intent { EMERGENCY, URGENT, EYE, MEDICINE, JUDGE, ANSWER, AGE, MODEL, UNKNOWN }
}
