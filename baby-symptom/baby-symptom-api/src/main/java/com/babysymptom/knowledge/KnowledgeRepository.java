package com.babysymptom.knowledge;

import com.babysymptom.domain.ContentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface KnowledgeRepository extends JpaRepository<KnowledgeArticle, Long> {
    List<KnowledgeArticle> findTop200ByOrderByUpdatedAtDesc();
    List<KnowledgeArticle> findTop200ByStatusOrderByUpdatedAtDesc(ContentStatus status);
    List<KnowledgeArticle> findByStatusOrderByUpdatedAtDesc(ContentStatus status);
    List<KnowledgeArticle> findByStatusAndTopicCodeOrderByUpdatedAtDesc(ContentStatus status, String topicCode);
    long countByStatus(ContentStatus status);
}
