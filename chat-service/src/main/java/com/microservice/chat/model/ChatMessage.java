package com.microservice.chat.model;

import lombok.*;

/**
 * DTO used for WebSocket STOMP message transfer.
 * Decoupled from the JPA entity so the wire format stays stable.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessage {

    private String sender;
    private String content;
    private Message.MessageType type;
    /** ISO-8601 formatted timestamp, set by the server before broadcasting. */
    private String timestamp;
}
