package com.microservice.chat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class ChatServiceApplicationTests {

    @Test
    void contextLoads() {
        // Verifies the Spring context starts successfully with H2 and all beans
    }
}
