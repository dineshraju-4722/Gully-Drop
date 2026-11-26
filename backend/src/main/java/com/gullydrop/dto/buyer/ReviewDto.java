package com.gullydrop.dto.buyer;

import com.gullydrop.entity.Review;
import com.gullydrop.enums.ReviewType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewDto {
    private Long id;
    private Long orderId;
    private Long reviewerId;
    private String reviewerName;
    private ReviewType reviewType;
    private Long productId;
    private String productTitle;
    private Long targetUserId;
    private String targetUserName;
    private Integer rating;
    private String comment;
    private Instant createdAt;

    public static ReviewDto fromEntity(Review review) {
        return ReviewDto.builder()
                .id(review.getId())
                .orderId(review.getOrder().getId())
                .reviewerId(review.getReviewer().getId())
                .reviewerName(review.getReviewer().getFullName())
                .reviewType(review.getReviewType())
                .productId(review.getProduct() != null ? review.getProduct().getId() : null)
                .productTitle(review.getProduct() != null ? review.getProduct().getTitle() : null)
                .targetUserId(review.getTargetUser() != null ? review.getTargetUser().getId() : null)
                .targetUserName(review.getTargetUser() != null ? review.getTargetUser().getFullName() : null)
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
