package com.babysymptom.classify;

import ai.djl.huggingface.tokenizers.Encoding;
import ai.djl.huggingface.tokenizers.HuggingFaceTokenizer;
import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * 用 ONNX Runtime 執行 PyTorch 匯出的分類模型。
 * 模型資料夾（app.classifier.dir）要有三個檔案，格式見 ml/README.md：
 *   model.onnx      輸入 input_ids、attention_mask（可另有 token_type_ids），輸出 spam_logits、category_logits
 *   tokenizer.json  Hugging Face tokenizer（tokenizer.save_pretrained 產生的那個檔）
 *   labels.json     {"version": "...", "spam": [...], "category": [...]}，順序要和模型輸出一致
 * 任何一個檔案不存在或載入失敗，分類器就停用，網站照常運作。
 */
@Component
public class OnnxContentClassifier implements ContentClassifier {
    private static final Logger log = LoggerFactory.getLogger(OnnxContentClassifier.class);
    private static final int MAX_LENGTH = 256;

    private OrtEnvironment env;
    private OrtSession session;
    private HuggingFaceTokenizer tokenizer;
    private List<String> spamLabels;
    private List<String> categoryLabels;
    private String version;

    public OnnxContentClassifier(@Value("${app.classifier.dir:models}") String dir) {
        Path base = Path.of(dir);
        Path model = base.resolve("model.onnx");
        Path tok = base.resolve("tokenizer.json");
        Path labels = base.resolve("labels.json");
        if (!Files.exists(model) || !Files.exists(tok) || !Files.exists(labels)) {
            log.info("找不到分類模型（{}），投稿分類功能先停用", base.toAbsolutePath());
            return;
        }
        try {
            JsonNode l = new ObjectMapper().readTree(labels.toFile());
            spamLabels = texts(l.get("spam"));
            categoryLabels = texts(l.get("category"));
            version = l.path("version").asText("unknown");
            if (!spamLabels.contains("NORMAL")) throw new IllegalArgumentException("labels.json 的 spam 一定要有 NORMAL");
            tokenizer = HuggingFaceTokenizer.newInstance(tok, Map.of(
                    "maxLength", String.valueOf(MAX_LENGTH), "truncation", "true", "padding", "false"));
            env = OrtEnvironment.getEnvironment();
            session = env.createSession(model.toString(), new OrtSession.SessionOptions());
            log.info("已載入投稿分類模型 {}（輸入 {}）", version, session.getInputNames());
        } catch (Throwable e) { // 包含原生函式庫載入失敗
            log.warn("投稿分類模型載入失敗，先停用：{}", e.toString());
            close();
        }
    }

    @Override
    public boolean isReady() { return session != null; }

    @Override
    public String modelVersion() { return isReady() ? version : null; }

    @Override
    public Optional<Classification> classify(String text) {
        if (!isReady() || text == null || text.isBlank()) return Optional.empty();
        try {
            Encoding enc = tokenizer.encode(text);
            Map<String, OnnxTensor> inputs = new HashMap<>();
            try {
                inputs.put("input_ids", tensor(enc.getIds()));
                inputs.put("attention_mask", tensor(enc.getAttentionMask()));
                if (session.getInputNames().contains("token_type_ids")) {
                    inputs.put("token_type_ids", tensor(enc.getTypeIds()));
                }
                try (OrtSession.Result out = session.run(inputs)) {
                    float[] spam = softmax(((float[][]) out.get("spam_logits").orElseThrow().getValue())[0]);
                    float[] cat = softmax(((float[][]) out.get("category_logits").orElseThrow().getValue())[0]);
                    double notNormal = 1.0 - spam[spamLabels.indexOf("NORMAL")];
                    return Optional.of(new Classification(
                            spamLabels.get(argmax(spam)), round(notNormal), categoryLabels.get(argmax(cat)), version));
                }
            } finally {
                inputs.values().forEach(OnnxTensor::close);
            }
        } catch (Exception e) {
            log.warn("投稿分類失敗，這筆先不分類：{}", e.toString());
            return Optional.empty();
        }
    }

    private OnnxTensor tensor(long[] values) throws Exception {
        return OnnxTensor.createTensor(env, new long[][] { values });
    }

    private static List<String> texts(JsonNode arr) {
        if (arr == null || !arr.isArray() || arr.isEmpty()) throw new IllegalArgumentException("labels.json 缺少標籤清單");
        List<String> out = new ArrayList<>();
        arr.forEach(n -> out.add(n.asText()));
        return out;
    }

    static float[] softmax(float[] x) {
        float max = Float.NEGATIVE_INFINITY;
        for (float v : x) max = Math.max(max, v);
        double sum = 0;
        float[] out = new float[x.length];
        for (int i = 0; i < x.length; i++) sum += out[i] = (float) Math.exp(x[i] - max);
        for (int i = 0; i < x.length; i++) out[i] /= (float) sum;
        return out;
    }

    private static int argmax(float[] x) {
        int best = 0;
        for (int i = 1; i < x.length; i++) if (x[i] > x[best]) best = i;
        return best;
    }

    private static double round(double v) { return Math.round(v * 1000) / 1000.0; }

    @PreDestroy
    void close() {
        try { if (session != null) session.close(); } catch (Exception ignored) { }
        if (tokenizer != null) tokenizer.close();
        session = null;
        tokenizer = null;
    }
}
