package com.babysymptom.classify;

/**
 * 一次分類的結果
 * @param spamLabel 垃圾判斷中機率最高的標籤
 * @param spamScore 不是正常內容（NORMAL）的機率
 * @param category  類別判斷中機率最高的標籤
 * @param model     模型版本（labels.json 的 version）
 */
public record Classification(String spamLabel, double spamScore, String category, String model) {}
