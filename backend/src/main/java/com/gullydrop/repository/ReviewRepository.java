package com.gullydrop.repository;

import com.gullydrop.entity.Review;
import com.gullydrop.enums.ReviewType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProductIdAndReviewTypeOrderByCreatedAtDesc(Long productId, ReviewType reviewType);
    List<Review> findByTargetUserIdAndReviewTypeOrderByCreatedAtDesc(Long targetUserId, ReviewType reviewType);
    List<Review> findByOrderIdOrderByCreatedAtDesc(Long orderId);
    boolean existsByOrderIdAndReviewerIdAndReviewType(Long orderId, Long reviewerId, ReviewType reviewType);
}
