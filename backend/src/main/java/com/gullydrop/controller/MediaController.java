package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.storage.StorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/media")
public class MediaController {

    private static final Set<String> ALLOWED_FOLDERS = Set.of(
            "products", "store-logos", "store-banners", "avatars", "kyc", "proofs", "general"
    );

    private final StorageService storageService;
    private UserRepository userRepository;
    private OrderRepository orderRepository;

    public MediaController(StorageService storageService) {
        this.storageService = storageService;
    }

    @Autowired(required = false)
    public void setRepositories(UserRepository userRepository, OrderRepository orderRepository) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "subfolder", required = false) String subfolder,
            @RequestParam(value = "folder", required = false) String folder) {
        String resolved = (subfolder != null && !subfolder.isBlank())
                ? subfolder.trim()
                : (folder != null && !folder.isBlank() ? folder.trim() : "general");
        if (!ALLOWED_FOLDERS.contains(resolved)) {
            throw new BadRequestException("Unsupported media upload folder: " + resolved);
        }
        String fileUrl = storageService.storeFile(file, resolved);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(Map.of("fileUrl", fileUrl), "File uploaded successfully"));
    }

    @GetMapping("/files/{subfolder}/{fileName:.+}")
    public ResponseEntity<Resource> serveFile(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String subfolder,
            @PathVariable String fileName) {
        if ("kyc".equalsIgnoreCase(subfolder) || "proofs".equalsIgnoreCase(subfolder)) {
            enforcePrivateMediaAccess(principal, subfolder.toLowerCase(), fileName);
        }

        Resource file = storageService.loadAsResource(fileName, subfolder);

        String contentType;
        try {
            contentType = Files.probeContentType(Paths.get(file.getFile().getAbsolutePath()));
        } catch (IOException ex) {
            contentType = "application/octet-stream";
        }

        if (contentType == null) {
            contentType = "application/octet-stream";
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.getFilename() + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .body(file);
    }

    private void enforcePrivateMediaAccess(UserPrincipal principal, String folder, String fileName) {
        if (principal == null) {
            throw new UnauthorizedException("Authentication required to view protected " + folder + " media.");
        }
        if (principal.getRoles().contains(Role.ADMIN)) {
            return;
        }
        if ("kyc".equals(folder) && userRepository != null) {
            User owner = userRepository.findById(principal.getId()).orElse(null);
            if (owner != null && owner.getKycDocUrl() != null && owner.getKycDocUrl().contains(fileName)) {
                return;
            }
            throw new UnauthorizedException("You can only view your own KYC verification document.");
        }
        if ("proofs".equals(folder) && orderRepository != null) {
            List<Order> participantOrders = new java.util.ArrayList<>();
            participantOrders.addAll(orderRepository.findByBuyerId(principal.getId()));
            participantOrders.addAll(orderRepository.findBySellerId(principal.getId()));
            participantOrders.addAll(orderRepository.findByCommuterId(principal.getId()));
            boolean ownsProof = participantOrders.stream().anyMatch(o ->
                    (o.getPickupPhotoUrl() != null && o.getPickupPhotoUrl().contains(fileName))
                            || (o.getDeliveryPhotoUrl() != null && o.getDeliveryPhotoUrl().contains(fileName)));
            if (ownsProof) {
                return;
            }
            throw new UnauthorizedException("Only order participants or admins can view handoff proof images.");
        }
    }
}
