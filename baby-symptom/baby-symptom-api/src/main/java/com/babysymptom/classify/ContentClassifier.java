package com.babysymptom.classify;

import java.util.Optional;

/** 投稿分類器。模型沒放或出錯時回傳 empty，呼叫端照常存資料。 */
public interface ContentClassifier {
    Optional<Classification> classify(String text);

    /** 模型是否已載入 */
    boolean isReady();

    /** 模型版本；沒載入時為 null */
    String modelVersion();
}
