package com.gullydrop.service;

import com.gullydrop.dto.buyer.*;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.ReviewType;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;

@Service
public class BuyerEngagementService {

    private final WishlistItemRepository wishlistRepository;
    private final RecentlyViewedProductRepository recentlyViewedRepository;
    private final SavedAddressRepository addressRepository;
    private final ReviewRepository reviewRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public BuyerEngagementService(WishlistItemRepository wishlistRepository,
                                  RecentlyViewedProductRepository recentlyViewedRepository,
                                  SavedAddressRepository addressRepository,
                                  ReviewRepository reviewRepository,
                                  SupportTicketRepository supportTicketRepository,
                                  ProductRepository productRepository,
                                  OrderRepository orderRepository,
                                  UserRepository userRepository) {
        this.wishlistRepository = wishlistRepository;
        this.recentlyViewedRepository = recentlyViewedRepository;
        this.addressRepository = addressRepository;
        this.reviewRepository = reviewRepository;
        this.supportTicketRepository = supportTicketRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    // --- Wishlist & Favourites ---

    @Transactional(readOnly = true)
    public List<WishlistItemDto> getWishlist(Long userId) {
        return wishlistRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(WishlistItemDto::fromEntity)
                .toList();
    }

    @Transactional
    public WishlistItemDto addToWishlist(Long userId, Long productId, boolean favourite) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        WishlistItem item = wishlistRepository.findByUserIdAndProductId(userId, productId)
                .orElseGet(() -> WishlistItem.builder().user(user).product(product).build());
        if (favourite) {
            item.setIsFavourite(true);
        }
        return WishlistItemDto.fromEntity(wishlistRepository.save(item));
    }

    @Transactional
    public WishlistItemDto toggleFavourite(Long userId, Long productId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        WishlistItem item = wishlistRepository.findByUserIdAndProductId(userId, productId).orElse(null);
        if (item == null) {
            item = WishlistItem.builder().user(user).product(product).isFavourite(true).build();
        } else {
            item.setIsFavourite(!Boolean.TRUE.equals(item.getIsFavourite()));
        }
        return WishlistItemDto.fromEntity(wishlistRepository.save(item));
    }

    @Transactional
    public void removeFromWishlist(Long userId, Long productId) {
        wishlistRepository.deleteByUserIdAndProductId(userId, productId);
    }

    // --- Recently Viewed ---

    @Transactional
    public void recordProductView(Long userId, Long productId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        RecentlyViewedProduct view = recentlyViewedRepository.findByUserIdAndProductId(userId, productId)
                .orElseGet(() -> RecentlyViewedProduct.builder().user(user).product(product).build());
        view.setViewedAt(Instant.now());
        recentlyViewedRepository.save(view);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getRecentlyViewed(Long userId) {
        return recentlyViewedRepository.findTop12ByUserIdOrderByViewedAtDesc(userId).stream()
                .map(rv -> ProductDto.fromEntity(rv.getProduct()))
                .toList();
    }

    // --- Saved Addresses ---

    @Transactional(readOnly = true)
    public List<SavedAddressDto> getAddresses(Long userId) {
        return addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId).stream()
                .map(SavedAddressDto::fromEntity)
                .toList();
    }

    @Transactional
    public SavedAddressDto createAddress(Long userId, SavedAddressRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        List<SavedAddress> existing = addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId);
        boolean shouldBeDefault = Boolean.TRUE.equals(request.getIsDefault()) || existing.isEmpty();

        if (shouldBeDefault) {
            existing.forEach(a -> a.setIsDefault(false));
            addressRepository.saveAll(existing);
        }

        SavedAddress address = SavedAddress.builder()
                .user(user)
                .label(request.getLabel().trim())
                .recipientName(request.getRecipientName().trim())
                .phone(request.getPhone().trim())
                .addressLine(request.getAddressLine().trim())
                .landmark(request.getLandmark() != null ? request.getLandmark().trim() : null)
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .isDefault(shouldBeDefault)
                .build();

        return SavedAddressDto.fromEntity(addressRepository.save(address));
    }

    @Transactional
    public SavedAddressDto updateAddress(Long userId, Long addressId, SavedAddressRequest request) {
        SavedAddress address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved address not found: " + addressId));

        if (Boolean.TRUE.equals(request.getIsDefault())) {
            List<SavedAddress> existing = addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId);
            existing.forEach(a -> a.setIsDefault(a.getId().equals(addressId)));
            addressRepository.saveAll(existing);
        }

        address.setLabel(request.getLabel().trim());
        address.setRecipientName(request.getRecipientName().trim());
        address.setPhone(request.getPhone().trim());
        address.setAddressLine(request.getAddressLine().trim());
        address.setLandmark(request.getLandmark() != null ? request.getLandmark().trim() : null);
        address.setLatitude(request.getLatitude());
        address.setLongitude(request.getLongitude());
        if (request.getIsDefault() != null) {
            address.setIsDefault(request.getIsDefault());
        }

        return SavedAddressDto.fromEntity(addressRepository.save(address));
    }

    @Transactional
    public SavedAddressDto setDefaultAddress(Long userId, Long addressId) {
        SavedAddress target = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved address not found: " + addressId));

        List<SavedAddress> all = addressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId);
        all.forEach(a -> a.setIsDefault(a.getId().equals(addressId)));
        addressRepository.saveAll(all);
        return SavedAddressDto.fromEntity(target);
    }

    @Transactional
    public void deleteAddress(Long userId, Long addressId) {
        SavedAddress address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved address not found: " + addressId));
        addressRepository.delete(address);
    }

    // --- Reviews & Ratings ---

    @Transactional
    public ReviewDto submitReview(Long reviewerId, ReviewRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.getOrderId()));
        User reviewer = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Reviewer not found: " + reviewerId));

        if (!order.getBuyer().getId().equals(reviewerId)) {
            throw new UnauthorizedException("Only the buyer of order #" + order.getId() + " can submit product, seller, and delivery ratings.");
        }
        if (order.getStatus() != OrderStatus.DELIVERED && order.getStatus() != OrderStatus.COMPLETED) {
            throw new BadRequestException("Orders can only be rated after delivery is verified (DELIVERED or COMPLETED).");
        }
        if (reviewRepository.existsByOrderIdAndReviewerIdAndReviewType(order.getId(), reviewerId, request.getReviewType())) {
            throw new BadRequestException("You have already submitted a " + request.getReviewType() + " review for order #" + order.getId());
        }

        User targetUser = null;
        Product product = null;

        if (request.getReviewType() == ReviewType.PRODUCT) {
            product = order.getProduct();
        } else if (request.getReviewType() == ReviewType.SELLER) {
            targetUser = order.getSeller();
        } else if (request.getReviewType() == ReviewType.DELIVERY) {
            if (order.getCommuter() == null) {
                throw new BadRequestException("No commuter assigned to order #" + order.getId());
            }
            targetUser = order.getCommuter();
        }

        Review review = Review.builder()
                .order(order)
                .reviewer(reviewer)
                .reviewType(request.getReviewType())
                .product(product)
                .targetUser(targetUser)
                .rating(request.getRating())
                .comment(request.getComment() != null ? request.getComment().trim() : null)
                .build();

        review = reviewRepository.save(review);

        if (product != null) {
            recomputeProductRating(product);
        }
        if (targetUser != null) {
            adjustTargetTrustScore(targetUser, request.getRating());
        }

        return ReviewDto.fromEntity(review);
    }

    @Transactional(readOnly = true)
    public List<ReviewDto> getProductReviews(Long productId) {
        return reviewRepository.findByProductIdAndReviewTypeOrderByCreatedAtDesc(productId, ReviewType.PRODUCT).stream()
                .map(ReviewDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewDto> getSellerReviews(Long sellerId) {
        return reviewRepository.findByTargetUserIdAndReviewTypeOrderByCreatedAtDesc(sellerId, ReviewType.SELLER).stream()
                .map(ReviewDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewDto> getOrderReviews(Long userId, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        boolean participant = order.getBuyer().getId().equals(userId)
                || order.getSeller().getId().equals(userId)
                || (order.getCommuter() != null && order.getCommuter().getId().equals(userId));
        if (!participant) {
            throw new UnauthorizedException("Not authorized to view reviews for order #" + orderId);
        }
        return reviewRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .map(ReviewDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getEligibleProductReviewOrders(Long userId, Long productId) {
        return orderRepository.findByBuyerId(userId).stream()
                .filter(o -> o.getProduct() != null && productId.equals(o.getProduct().getId()))
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED || o.getStatus() == OrderStatus.COMPLETED)
                .filter(o -> !reviewRepository.existsByOrderIdAndReviewerIdAndReviewType(
                        o.getId(), userId, ReviewType.PRODUCT))
                .map(OrderDto::fromEntity)
                .toList();
    }

    // --- Support Tickets ---

    @Transactional
    public SupportTicketDto createTicket(Long userId, SupportTicketRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        Order order = null;
        if (request.getOrderId() != null) {
            order = orderRepository.findById(request.getOrderId())
                    .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.getOrderId()));
            boolean participant = order.getBuyer().getId().equals(userId)
                    || order.getSeller().getId().equals(userId)
                    || (order.getCommuter() != null && order.getCommuter().getId().equals(userId));
            if (!participant) {
                throw new UnauthorizedException("You can only link support tickets to your own orders.");
            }
        }

        SupportTicket ticket = SupportTicket.builder()
                .user(user)
                .order(order)
                .category(request.getCategory().trim())
                .subject(request.getSubject().trim())
                .description(request.getDescription().trim())
                .build();

        return SupportTicketDto.fromEntity(supportTicketRepository.save(ticket));
    }

    @Transactional(readOnly = true)
    public List<SupportTicketDto> getUserTickets(Long userId) {
        return supportTicketRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(SupportTicketDto::fromEntity)
                .toList();
    }

    private void recomputeProductRating(Product product) {
        List<Review> productReviews = reviewRepository.findByProductIdAndReviewTypeOrderByCreatedAtDesc(product.getId(), ReviewType.PRODUCT);
        if (productReviews.isEmpty()) {
            product.setAverageRating(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            product.setReviewCount(0);
        } else {
            double avg = productReviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
            product.setAverageRating(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
            product.setReviewCount(productReviews.size());
        }
        productRepository.save(product);
    }

    private void adjustTargetTrustScore(User targetUser, int rating) {
        int current = targetUser.getTrustScore() != null ? targetUser.getTrustScore() : 50;
        int delta = switch (rating) {
            case 5 -> 2;
            case 4 -> 1;
            case 2 -> -2;
            case 1 -> -4;
            default -> 0;
        };
        targetUser.setTrustScore(Math.max(0, Math.min(100, current + delta)));
        userRepository.save(targetUser);
    }
}
