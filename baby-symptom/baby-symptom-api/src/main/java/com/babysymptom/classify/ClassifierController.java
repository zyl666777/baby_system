package com.babysymptom.classify;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.HashMap;
import java.util.Map;

/** 後台顯示分類模型是否已載入（/api/admin/** 需要 ADMIN） */
@RestController
public class ClassifierController {
    private final ContentClassifier classifier;

    public ClassifierController(ContentClassifier classifier) { this.classifier = classifier; }

    @GetMapping("/api/admin/classifier")
    public Map<String, Object> status() {
        Map<String, Object> m = new HashMap<>();
        m.put("ready", classifier.isReady());
        m.put("model", classifier.modelVersion());
        return m;
    }
}
