package com.gullydrop.repository;

import com.gullydrop.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    List<Product> findBySellerId(Long sellerId);
    List<Product> findBySellerIdAndIsAvailableTrue(Long sellerId);
    List<Product> findByIsAvailableTrue();
    boolean existsByTitle(String title);

    @Query("SELECT DISTINCT p.category FROM Product p WHERE p.isAvailable = true ORDER BY p.category ASC")
    List<String> findDistinctAvailableCategories();

    List<Product> findTop8ByTitleContainingIgnoreCaseAndIsAvailableTrueOrderByTitleAsc(String query);
}
