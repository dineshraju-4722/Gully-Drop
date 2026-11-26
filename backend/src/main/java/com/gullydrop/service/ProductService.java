package com.gullydrop.service;

import com.gullydrop.dto.product.CreateProductRequest;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.dto.product.StorefrontDto;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.Review;
import com.gullydrop.entity.User;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.ReviewType;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.ReviewRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import jakarta.persistence.criteria.Predicate;
import org.locationtech.jts.geom.Point;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;

    public ProductService(ProductRepository productRepository,
                          UserRepository userRepository,
                          ReviewRepository reviewRepository) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
    }

    @Transactional
    public ProductDto createProduct(Long sellerId, CreateProductRequest request) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("Seller not found: " + sellerId));

        if (!seller.hasRole(Role.SELLER)) {
            seller.getRoleSet().add(Role.SELLER);
            userRepository.save(seller);
        }

        Point pickupLocation = GeometryUtils.createPoint(request.getPickupLongitude(), request.getPickupLatitude());
        int stock = request.getStockQuantity() != null && request.getStockQuantity() >= 0
                ? request.getStockQuantity()
                : 25;
        String joinedGallery = request.getGalleryUrls() != null && !request.getGalleryUrls().isEmpty()
                ? request.getGalleryUrls().stream().map(String::trim).filter(s -> !s.isBlank()).collect(Collectors.joining("\n"))
                : null;

        Product product = Product.builder()
                .seller(seller)
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .price(request.getPrice())
                .category(request.getCategory().trim())
                .packageTier(request.getPackageTier())
                .maxTransitMinutes(request.getMaxTransitMinutes() != null ? request.getMaxTransitMinutes() : 60)
                .pickupLocation(pickupLocation)
                .pickupAddress(request.getPickupAddress().trim())
                .stockQuantity(stock)
                .imageUrl(request.getImageUrl())
                .galleryUrls(joinedGallery)
                .isAvailable(stock > 0)
                .build();

        product = productRepository.save(product);
        return ProductDto.fromEntity(product);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getAvailableProducts() {
        return productRepository.findByIsAvailableTrue().stream()
                .map(ProductDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDto> searchProducts(String query,
                                           String category,
                                           PackageTier packageTier,
                                           BigDecimal minPrice,
                                           BigDecimal maxPrice,
                                           BigDecimal minRating,
                                           Boolean inStockOnly,
                                           Long sellerId,
                                           String sort) {
        Specification<Product> spec = (root, criteriaQuery, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("isAvailable")));

            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("category")), pattern),
                        cb.like(cb.lower(root.get("pickupAddress")), pattern)
                ));
            }
            if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category.trim())) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }
            if (packageTier != null) {
                predicates.add(cb.equal(root.get("packageTier"), packageTier));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }
            if (minRating != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("averageRating"), minRating));
            }
            if (Boolean.TRUE.equals(inStockOnly)) {
                predicates.add(cb.greaterThan(root.get("stockQuantity"), 0));
            }
            if (sellerId != null) {
                predicates.add(cb.equal(root.get("seller").get("id"), sellerId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort springSort = switch (sort != null ? sort.trim().toLowerCase() : "newest") {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "rating_desc" -> Sort.by(Sort.Direction.DESC, "averageRating", "reviewCount");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };

        return productRepository.findAll(spec, springSort).stream()
                .map(ProductDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> autocomplete(String query) {
        if (query == null || query.isBlank()) {
            return List.of();
        }
        return productRepository.findTop8ByTitleContainingIgnoreCaseAndIsAvailableTrueOrderByTitleAsc(query.trim()).stream()
                .map(p -> {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("id", p.getId());
                    entry.put("title", p.getTitle());
                    entry.put("category", p.getCategory());
                    entry.put("price", p.getPrice());
                    return entry;
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCategories() {
        List<Product> products = productRepository.findByIsAvailableTrue();
        Map<String, Long> counts = new LinkedHashMap<>();
        products.stream()
                .sorted((a, b) -> a.getCategory().compareToIgnoreCase(b.getCategory()))
                .forEach(p -> counts.merge(p.getCategory(), 1L, Long::sum));

        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<String, Long> e : counts.entrySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("category", e.getKey());
            row.put("count", e.getValue());
            result.add(row);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public StorefrontDto getStorefront(Long sellerId) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("Seller storefront not found: " + sellerId));

        List<ProductDto> products = productRepository.findBySellerIdAndIsAvailableTrue(sellerId).stream()
                .map(ProductDto::fromEntity)
                .toList();

        List<Review> sellerReviews = reviewRepository.findByTargetUserIdAndReviewTypeOrderByCreatedAtDesc(sellerId, ReviewType.SELLER);
        BigDecimal avgRating = sellerReviews.isEmpty()
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.valueOf(sellerReviews.stream().mapToInt(Review::getRating).average().orElse(0.0))
                        .setScale(2, RoundingMode.HALF_UP);

        ProductDto first = products.isEmpty() ? null : products.get(0);

        return StorefrontDto.builder()
                .sellerId(seller.getId())
                .sellerName(seller.getFullName())
                .kycStatus(seller.getKycStatus())
                .trustScore(seller.getTrustScore())
                .completedTripsCount(seller.getCompletedTripsCount())
                .productCount(products.size())
                .averageSellerRating(avgRating)
                .sellerReviewCount(sellerReviews.size())
                .pickupAddress(first != null ? first.getPickupAddress() : null)
                .pickupLatitude(first != null ? first.getPickupLatitude() : null)
                .pickupLongitude(first != null ? first.getPickupLongitude() : null)
                .products(products)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ProductDto> getSellerProducts(Long sellerId) {
        return productRepository.findBySellerId(sellerId).stream()
                .map(ProductDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductDto getProductById(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + productId));
        return ProductDto.fromEntity(product);
    }
}
