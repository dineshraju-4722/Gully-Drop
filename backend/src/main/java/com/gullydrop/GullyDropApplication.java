package com.gullydrop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class GullyDropApplication {

    public static void main(String[] args) {
        SpringApplication.run(GullyDropApplication.class, args);
    }
}
