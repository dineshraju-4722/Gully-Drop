package com.gullydrop.repository;

import com.gullydrop.entity.DeliveryIssue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DeliveryIssueRepository extends JpaRepository<DeliveryIssue, Long> {
    List<DeliveryIssue> findByOrderIdOrderByCreatedAtDesc(Long orderId);
    List<DeliveryIssue> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
}
