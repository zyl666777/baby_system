package com.babysymptom.assistant;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

/** 開關：預設不建立 Claude 用戶端；開啟時能正常建立（不會呼叫 API） */
class AssistantSwitchTest {
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withBean(ObjectMapper.class)
            .withBean(GuideArticles.class)
            .withUserConfiguration(ClaudeQuestionReader.class)
            .withPropertyValues("app.assistant.model=claude-opus-5-6");

    @Test
    void offByDefault() {
        context.run(c -> assertThat(c).doesNotHaveBean(QuestionReader.class));
    }

    @Test
    void onWhenEnabled() {
        context.withPropertyValues("app.assistant.enabled=true").run(c -> assertThat(c).hasSingleBean(QuestionReader.class));
    }
}
