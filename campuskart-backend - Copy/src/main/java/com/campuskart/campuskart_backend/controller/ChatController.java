package com.campuskart.campuskart_backend.controller;

import com.campuskart.campuskart_backend.dto.request.ChatMessageDto;
import com.campuskart.campuskart_backend.entity.ChatMessage;
import com.campuskart.campuskart_backend.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final SimpMessagingTemplate messagingTemplate;

    // WebSocket endpoint for sending real-time messages
    @MessageMapping("/chat/{orderId}")
    public void sendMessage(@DestinationVariable UUID orderId, @Payload ChatMessageDto chatMessageDto, Principal principal) {
        try {
            ChatMessage savedMessage = chatService.saveMessage(orderId, principal.getName(), chatMessageDto.getContent());

            chatMessageDto.setSenderName(savedMessage.getSender().getName());
            chatMessageDto.setSenderId(savedMessage.getSender().getId());
            chatMessageDto.setTimestamp(savedMessage.getTimestamp());

            // Broadcast the message to all users subscribed to this order's chat topic
            messagingTemplate.convertAndSend("/topic/orders/" + orderId, chatMessageDto);
        } catch (IllegalStateException e) {
            // Send error exclusively back to the user trying to send a message on a closed chat
            messagingTemplate.convertAndSendToUser(principal.getName(), "/queue/errors", e.getMessage());
        }
    }

    // REST endpoint to load existing chat history when the UI opens the chat screen
    @GetMapping("/api/chat/{orderId}")
    public ResponseEntity<List<ChatMessageDto>> getChatHistory(@PathVariable UUID orderId, Principal principal) {
        return ResponseEntity.ok(chatService.getChatHistory(orderId, principal.getName()));
    }
}