package com.gullydrop.repository;

import com.gullydrop.entity.SavedRoute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SavedRouteRepository extends JpaRepository<SavedRoute, Long> {
    List<SavedRoute> findByUserIdOrderByUpdatedAtDesc(Long userId);
    Optional<SavedRoute> findByIdAndUserId(Long id, Long userId);
}
