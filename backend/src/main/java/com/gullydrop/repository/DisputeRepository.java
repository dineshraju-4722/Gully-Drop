package com.gullydrop.repository;

import com.gullydrop.entity.Dispute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DisputeRepository extends JpaRepository<Dispute, Long> {
    List<Dispute> findAllByOrderByCreatedAtDesc();
    List<Dispute> findByOrderIdOrderByCreatedAtDesc(Long orderId);
}
