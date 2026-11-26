package com.gullydrop.service.storage;

import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class FileSystemStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(FileSystemStorageService.class);

    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList("jpg", "jpeg", "png", "webp", "pdf");

    private final Path rootLocation;

    public FileSystemStorageService(@Value("${gullydrop.storage.upload-dir:${app.storage.upload-dir:uploads}}") String uploadDir) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(rootLocation);
            Files.createDirectories(rootLocation.resolve("kyc"));
            Files.createDirectories(rootLocation.resolve("proofs"));
            Files.createDirectories(rootLocation.resolve("general"));
        } catch (IOException e) {
            log.error("Could not initialize storage directories: {}", e.getMessage());
        }
    }

    @Override
    public String storeFile(MultipartFile file, String subfolder) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Failed to store empty file");
        }

        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "upload");

        // Path traversal defense
        if (originalFilename.contains("..")) {
            throw new BadRequestException("Filename contains invalid path sequence " + originalFilename);
        }

        String fileExtension = getFileExtension(originalFilename).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(fileExtension)) {
            throw new BadRequestException("File type not allowed. Allowed types: " + ALLOWED_EXTENSIONS);
        }

        String sanitizedSubfolder = (subfolder == null || subfolder.isBlank()) ? "general" : subfolder.replaceAll("[^a-zA-Z0-9_-]", "");

        String uniqueFileName = UUID.randomUUID() + "." + fileExtension;

        try {
            Path targetDir = this.rootLocation.resolve(sanitizedSubfolder);
            if (!Files.exists(targetDir)) {
                Files.createDirectories(targetDir);
            }

            Path destinationFile = targetDir.resolve(uniqueFileName).normalize();

            // Security check: ensure file is inside targetDir
            if (!destinationFile.startsWith(this.rootLocation)) {
                throw new BadRequestException("Cannot store file outside current directory");
            }

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
            }

            return "/api/media/files/" + sanitizedSubfolder + "/" + uniqueFileName;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file " + originalFilename, e);
        }
    }

    @Override
    public Resource loadAsResource(String fileName, String subfolder) {
        try {
            String sanitizedSubfolder = (subfolder == null || subfolder.isBlank()) ? "general" : subfolder.replaceAll("[^a-zA-Z0-9_-]", "");
            Path filePath = this.rootLocation.resolve(sanitizedSubfolder).resolve(fileName).normalize();

            if (!filePath.startsWith(this.rootLocation)) {
                throw new BadRequestException("Invalid path sequence");
            }

            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() || resource.isReadable()) {
                return resource;
            } else {
                throw new ResourceNotFoundException("Could not read file: " + fileName);
            }
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Could not read file: " + fileName);
        }
    }

    @Override
    public void deleteFile(String fileName, String subfolder) {
        try {
            String sanitizedSubfolder = (subfolder == null || subfolder.isBlank()) ? "general" : subfolder.replaceAll("[^a-zA-Z0-9_-]", "");
            Path filePath = this.rootLocation.resolve(sanitizedSubfolder).resolve(fileName).normalize();
            if (filePath.startsWith(this.rootLocation)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException e) {
            log.warn("Failed to delete file {}: {}", fileName, e.getMessage());
        }
    }

    private String getFileExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        if (dotIndex > 0 && dotIndex < filename.length() - 1) {
            return filename.substring(dotIndex + 1);
        }
        return "";
    }
}
