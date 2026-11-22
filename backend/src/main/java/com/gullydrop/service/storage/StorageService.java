package com.gullydrop.service.storage;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface StorageService {

    String storeFile(MultipartFile file, String subfolder);

    Resource loadAsResource(String fileName, String subfolder);

    void deleteFile(String fileName, String subfolder);
}
