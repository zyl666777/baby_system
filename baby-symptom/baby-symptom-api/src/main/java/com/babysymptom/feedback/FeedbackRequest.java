package com.babysymptom.feedback;

import jakarta.validation.constraints.*;

/** 前台送出的回報。website 是隱藏欄位（蜜罐），正常使用者看不到也不會填，有填的視為機器人。 */
public record FeedbackRequest(
        @NotNull(message = "缺少頁面") Feedback.Page page,
        @Size(max = 60) String targetCode,
        @Size(max = 100) String targetName,
        @NotNull(message = "請選問題類型") Feedback.Category category,
        @NotBlank(message = "請說明哪裡有誤") @Size(min = 5, max = 1000, message = "說明請寫 5 到 1000 字") String message,
        @Size(max = 500, message = "網址太長") @Pattern(regexp = "^$|^https?://\\S+$", message = "來源網址要以 http:// 或 https:// 開頭") String sourceUrl,
        @Size(max = 100, message = "聯絡方式請在 100 字以內") String contact,
        String website) {}
