package com.babysymptom.knowledge;

import com.babysymptom.domain.ContentStatus;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

/** 衛教知識的請求與回應格式 */
public final class KnowledgeDtos {
    private KnowledgeDtos() {}

    private static final String URL = "^$|^https?://\\S+$";
    private static final String CODE = "^$|^[a-z0-9-]{1,60}$";

    /** 前台投稿。role 只能是家長或醫護；website 是蜜罐欄位，有填的視為機器人。 */
    public record Submission(
            @NotNull(message = "請選擇身分") KnowledgeArticle.AuthorRole role,
            @Size(max = 50, message = "署名請在 50 字以內") String authorName,
            @NotBlank(message = "請填標題") @Size(max = 100, message = "標題請在 100 字以內") String title,
            @NotBlank(message = "請填內容") @Size(min = 20, max = 3000, message = "內容請寫 20 到 3000 字") String body,
            @Pattern(regexp = CODE, message = "主題代碼格式不正確") String topicCode,
            @Size(max = 500, message = "網址太長") @Pattern(regexp = URL, message = "出處網址要以 http:// 或 https:// 開頭") String sourceUrl,
            String website) {}

    /** 管理員新增或修改 */
    public record AdminRequest(
            @NotBlank(message = "請填標題") @Size(max = 100, message = "標題請在 100 字以內") String title,
            @NotBlank(message = "請填內容") @Size(max = 3000, message = "內容請在 3000 字以內") String body,
            @Pattern(regexp = CODE, message = "主題代碼只能用小寫英文、數字、連字號") String topicCode,
            @Size(max = 500, message = "網址太長") @Pattern(regexp = URL, message = "出處網址要以 http:// 或 https:// 開頭") String sourceUrl,
            @NotNull(message = "請選狀態") ContentStatus status,
            @Size(max = 50) String reviewedBy,
            LocalDate reviewedAt,
            @Size(max = 500, message = "審閱備註請在 500 字以內") String adminNote,
            Long version) {}

    /** 前台看到的欄位：不含審閱備註、IP 等內部資料 */
    public record PublicArticle(Long id, String title, String body, String topicCode, String sourceUrl,
                                KnowledgeArticle.AuthorRole authorRole, String authorName,
                                String reviewedBy, LocalDate reviewedAt) {
        static PublicArticle of(KnowledgeArticle a) {
            return new PublicArticle(a.getId(), a.getTitle(), a.getBody(), a.getTopicCode(), a.getSourceUrl(),
                    a.getAuthorRole(), a.getAuthorName(), a.getReviewedBy(), a.getReviewedAt());
        }
    }
}
