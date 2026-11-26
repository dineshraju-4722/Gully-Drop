package com.gullydrop.dto.matching;

import com.gullydrop.dto.order.OrderDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchedOrderDto {
    private OrderDto order;
    private Double pickupDistanceMeters;
    private Double dropDistanceMeters;
    private Double estimatedDetourMinutes;
    private boolean isDetourAcceptable;
}
