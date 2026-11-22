package com.gullydrop.repository;

import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.enums.TripStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommuterTripRepository extends JpaRepository<CommuterTrip, Long> {
    List<CommuterTrip> findByCommuterId(Long commuterId);
    List<CommuterTrip> findByStatus(TripStatus status);
}
