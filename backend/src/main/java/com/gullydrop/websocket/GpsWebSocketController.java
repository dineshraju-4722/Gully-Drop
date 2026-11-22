package com.gullydrop.websocket;

import com.gullydrop.dto.tracking.GpsLocationDto;
import com.gullydrop.service.GpsTrackingService;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

@Controller
public class GpsWebSocketController {

    private final GpsTrackingService gpsTrackingService;

    public GpsWebSocketController(GpsTrackingService gpsTrackingService) {
        this.gpsTrackingService = gpsTrackingService;
    }

    @MessageMapping("/tracking/update")
    public void handleGpsUpdate(@Payload GpsLocationDto location) {
        if (location != null && location.getCommuterId() != null) {
            gpsTrackingService.updateLocation(location.getCommuterId(), location.getOrderId(), location);
        }
    }
}
