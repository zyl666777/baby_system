package com.babysymptom.feedback;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findTop200ByOrderByCreatedAtDesc();
    List<Feedback> findTop200ByStatusOrderByCreatedAtDesc(Feedback.Status status);
    long countByStatus(Feedback.Status status);
}
