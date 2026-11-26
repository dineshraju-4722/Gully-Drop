package com.gullydrop.repository;

import com.gullydrop.entity.CommuterVehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CommuterVehicleRepository extends JpaRepository<CommuterVehicle, Long> {
    List<CommuterVehicle> findByUserIdOrderByIsPrimaryDescUpdatedAtDesc(Long userId);
    Optional<CommuterVehicle> findByIdAndUserId(Long id, Long userId);
}
