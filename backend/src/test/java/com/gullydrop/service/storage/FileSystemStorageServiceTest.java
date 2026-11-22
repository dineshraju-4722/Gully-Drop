package com.gullydrop.service.storage;

import com.gullydrop.exception.BadRequestException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FileSystemStorageServiceTest {

    @TempDir
    Path tempDir;

    private FileSystemStorageService storageService;

    @BeforeEach
    void setUp() {
        storageService = new FileSystemStorageService(tempDir.toString());
        storageService.init();
    }

    @Test
    @DisplayName("Successfully stores valid image file and returns URL")
    void testStoreValidImageFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "kyc_id.png",
                "image/png",
                "fake image content".getBytes()
        );

        String fileUrl = storageService.storeFile(file, "kyc");

        assertThat(fileUrl).isNotNull();
        assertThat(fileUrl).startsWith("/api/media/files/kyc/");
        assertThat(fileUrl).endsWith(".png");

        String fileName = fileUrl.substring(fileUrl.lastIndexOf('/') + 1);
        Resource resource = storageService.loadAsResource(fileName, "kyc");
        assertThat(resource.exists()).isTrue();
        assertThat(resource.isReadable()).isTrue();
    }

    @Test
    @DisplayName("Rejects empty file upload")
    void testRejectEmptyFile() {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file",
                "empty.jpg",
                "image/jpeg",
                new byte[0]
        );

        assertThatThrownBy(() -> storageService.storeFile(emptyFile, "proofs"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Failed to store empty file");
    }

    @Test
    @DisplayName("Rejects path traversal in filename")
    void testRejectPathTraversalFilename() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "../../malicious.png",
                "image/png",
                "payload".getBytes()
        );

        assertThatThrownBy(() -> storageService.storeFile(file, "proofs"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("invalid path sequence");
    }

    @Test
    @DisplayName("Rejects disallowed file types")
    void testRejectDisallowedFileType() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "exploit.exe",
                "application/x-msdownload",
                "binary content".getBytes()
        );

        assertThatThrownBy(() -> storageService.storeFile(file, "general"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("File type not allowed");
    }

    @Test
    @DisplayName("Successfully deletes stored file")
    void testDeleteFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "temp.pdf",
                "application/pdf",
                "pdf data".getBytes()
        );

        String fileUrl = storageService.storeFile(file, "general");
        String fileName = fileUrl.substring(fileUrl.lastIndexOf('/') + 1);

        assertThat(storageService.loadAsResource(fileName, "general").exists()).isTrue();

        storageService.deleteFile(fileName, "general");

        assertThatThrownBy(() -> storageService.loadAsResource(fileName, "general"))
                .hasMessageContaining("Could not read file");
    }
}
