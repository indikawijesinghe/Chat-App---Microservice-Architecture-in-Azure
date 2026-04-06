package com.microservice.chat.controller;

import com.microservice.chat.model.ChatMessage;
import com.microservice.chat.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST API for chat messages.
 *
 * GET  /api/messages        → last 50 messages (history on page load)
 * GET  /api/messages/health → liveness probe
 */
@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class MessageRestController {

    private final MessageService messageService;

    @GetMapping
    public ResponseEntity<List<ChatMessage>> getMessages() {
        return ResponseEntity.ok(messageService.getRecentMessages());
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "service", "chat-service",
            "version", "1.0.0"
        ));
    }
}
