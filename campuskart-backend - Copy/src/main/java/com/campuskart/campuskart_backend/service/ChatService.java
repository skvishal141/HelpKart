package com.campuskart.campuskart_backend.service;

import com.campuskart.campuskart_backend.dto.request.ChatMessageDto;
import com.campuskart.campuskart_backend.entity.ChatMessage;
import com.campuskart.campuskart_backend.entity.Order;
import com.campuskart.campuskart_backend.entity.OrderStatus;
import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.repository.ChatMessageRepository;
import com.campuskart.campuskart_backend.repository.OrderRepository;
import com.campuskart.campuskart_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ChatMessageRepository chatMessageRepository;

    public ChatMessage saveMessage(UUID orderId, String senderEmail, String content) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!canChat(order)) {
            throw new IllegalStateException("Chat is closed for this order.");
        }

        User sender = userRepository.findByEmail(senderEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean isConsumer = order.getConsumer().getId().equals(sender.getId());
        boolean isSupplier = order.getSupplier() != null && order.getSupplier().getId().equals(sender.getId());
        if (!isConsumer && !isSupplier) {
            throw new SecurityException("Unauthorized to send messages in this chat");
        }

        ChatMessage message = ChatMessage.builder()
                .order(order)
                .sender(sender)
                .content(content)
                .build();

        return chatMessageRepository.save(message);
    }
    public List<ChatMessageDto> getChatHistory(UUID orderId, String email) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        // Optional: Verify that the requester is either the consumer or the supplier
        User user = userRepository.findByEmail(email).orElseThrow();
        if (!order.getConsumer().getId().equals(user.getId()) &&
                (order.getSupplier() == null || !order.getSupplier().getId().equals(user.getId()))) {
            throw new SecurityException("Unauthorized to view this chat");
        }

        return chatMessageRepository.findByOrderIdOrderByTimestampAsc(orderId).stream()
                .map(msg -> ChatMessageDto.builder()
                        .content(msg.getContent())
                        .senderName(msg.getSender().getName())
                        .senderId(msg.getSender().getId())
                        .timestamp(msg.getTimestamp())
                        .build())
                .collect(Collectors.toList());
    }

    private boolean canChat(Order order) {
        if (order.getStatus() == OrderStatus.ACCEPTED || order.getStatus() == OrderStatus.PURCHASED) {
            return true;
        }
        if (order.getStatus() == OrderStatus.DELIVERED && order.getDeliveredAt() != null) {
            return LocalDateTime.now().isBefore(order.getDeliveredAt().plusHours(24));
        }
        return false;
    }
}
