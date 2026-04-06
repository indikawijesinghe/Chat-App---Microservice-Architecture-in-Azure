package com.microservice.chat.controller;

import com.microservice.chat.model.ChatMessage;
import com.microservice.chat.model.Message;
import com.microservice.chat.service.MessageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

/**
 * STOMP WebSocket message handler.
 *
 * /app/chat.send  → persist + broadcast to /topic/messages
 * /app/chat.join  → record join event + broadcast to /topic/messages
 */
@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatMessageController {

    private final MessageService messageService;

    @MessageMapping("/chat.send")
    @SendTo("/topic/messages")
    public ChatMessage sendMessage(@Payload ChatMessage chatMessage) {
        log.info("Message from {}: {}", chatMessage.getSender(), chatMessage.getContent());
        return messageService.saveAndReturn(chatMessage);
    }

    @MessageMapping("/chat.join")
    @SendTo("/topic/messages")
    public ChatMessage userJoined(@Payload ChatMessage chatMessage,
                                  SimpMessageHeaderAccessor headerAccessor) {
        headerAccessor.getSessionAttributes().put("username", chatMessage.getSender());
        chatMessage.setType(Message.MessageType.JOIN);
        chatMessage.setContent(chatMessage.getSender() + " has joined the chat! 👋");
        log.info("User joined: {}", chatMessage.getSender());
        return messageService.saveAndReturn(chatMessage);
    }
}
