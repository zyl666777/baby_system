package com.babysymptom.assistant;

import java.time.LocalDate;

/** 判讀家長的一句話。實作可以換成別的模型；失敗時丟出 ReadFailedException，前台會改用規則版 */
public interface QuestionReader {
    /** @param previousArticle 上一題回答的文章 id，沒有則為 null（用來理解「那要多久？」這種接續的問題） */
    QuestionReading read(String question, String previousArticle, LocalDate today);

    class ReadFailedException extends RuntimeException {
        public ReadFailedException(String message) { super(message); }
        public ReadFailedException(String message, Throwable cause) { super(message, cause); }
    }
}
