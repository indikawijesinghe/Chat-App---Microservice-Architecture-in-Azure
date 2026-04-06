package com.microservice.chat.repository;

import com.microservice.chat.model.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    /**
     * Returns the 50 most recent messages ordered oldest-first for display.
     * Spring Data generates: SELECT * FROM messages ORDER BY timestamp DESC LIMIT 50
     * then reversed in the service layer.
     */
    List<Message> findTop50ByOrderByTimestampDesc();
}
