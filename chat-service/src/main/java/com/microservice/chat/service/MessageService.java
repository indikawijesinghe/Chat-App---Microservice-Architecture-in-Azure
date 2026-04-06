package com.microservice.chat.service;

import com.microservice.chat.model.ChatMessage;
import com.microservice.chat.model.Message;
import com.microservice.chat.repository.MessageRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class MessageService {

    private final MessageRepository messageRepository;
    private final MeterRegistry meterRegistry;

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /**
     * Load the last 50 messages in chronological order (oldest first).
     */
    @Transactional(readOnly = true)
    public List<ChatMessage> getRecentMessages() {
        List<Message> messages = messageRepository.findTop50ByOrderByTimestampDesc();
        Collections.reverse(messages); // restore chronological order
        return messages.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Persist a new message and return the enriched DTO with server timestamp.
     * Increments Prometheus counter: chat_messages_total
     */
    @Transactional
    public ChatMessage saveAndReturn(ChatMessage chatMessage) {
        Message entity = Message.builder()
                .sender(chatMessage.getSender())
                .content(chatMessage.getContent())
                .type(chatMessage.getType() != null
                        ? chatMessage.getType()
                        : Message.MessageType.CHAT)
                .timestamp(LocalDateTime.now())
                .build();

        messageRepository.save(entity);

        // Prometheus metric
        Counter.builder("chat.messages.total")
                .tag("type", entity.getType().name().toLowerCase())
                .description("Total chat messages by type")
                .register(meterRegistry)
                .increment();

        log.debug("Message saved – sender={}, type={}", entity.getSender(), entity.getType());

        chatMessage.setTimestamp(entity.getTimestamp().format(FORMATTER));
        return chatMessage;
    }

    private ChatMessage toDto(Message m) {
        return ChatMessage.builder()
                .sender(m.getSender())
                .content(m.getContent())
                .type(m.getType())
                .timestamp(m.getTimestamp().format(FORMATTER))
                .build();
    }
}
