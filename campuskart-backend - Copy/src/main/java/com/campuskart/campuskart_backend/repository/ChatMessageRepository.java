package com.campuskart.campuskart_backend.repository;

import com.campuskart.campuskart_backend.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    List<ChatMessage> findByOrderIdOrderByTimestampAsc(UUID orderId);
}