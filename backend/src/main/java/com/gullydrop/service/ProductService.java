package com.gullydrop.service;

import com.gullydrop.dto.product.CreateProductRequest;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public ProductService(ProductRepository productRepository, UserRepository userRepository) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ProductDto createProduct(Long sellerId, CreateProductRequest request) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("Seller not found: " + sellerId));

        if (!seller.hasRole(Role.SELLER)) {
            // Auto-grant SELLER role if creating product
            seller.getRoleSet().add(Role.SELLER);
            userRepository.save(seller);
        }

        Point pickupLocation = GeometryUtils.createPoint(request.getPickupLongitude(), request.getPickupLatitude());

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
                .isAvailable(true)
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
