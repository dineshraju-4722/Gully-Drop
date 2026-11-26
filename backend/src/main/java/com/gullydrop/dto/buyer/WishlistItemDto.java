package com.gullydrop.dto.buyer;

import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.entity.WishlistItem;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WishlistItemDto {
    private Long id;
    private ProductDto product;
    private Boolean isFavourite;
    private Instant createdAt;

    public static WishlistItemDto fromEntity(WishlistItem item) {
        return WishlistItemDto.builder()
                .id(item.getId())
                .product(ProductDto.fromEntity(item.getProduct()))
                .isFavourite(Boolean.TRUE.equals(item.getIsFavourite()))
                .createdAt(item.getCreatedAt())
                .build();
    }
}
