package com.campuskart.campuskart_backend.controller;
import com.campuskart.campuskart_backend.dto.request.ChatMessageDto;
import com.campuskart.campuskart_backend.entity.ChatMessage;
import com.campuskart.campuskart_backend.entity.MessageStatus;
import com.campuskart.campuskart_backend.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
@RestController
@RequiredArgsConstructor
public class ChatController{
  private final ChatService chatService;
  private final SimpMessagingTemplate messagingTemplate;
  @MessageMapping("/chat/{orderId}")
  public void sendMessage(@DestinationVariable UUID orderId,@Payload ChatMessageDto chatMessageDto,Principal principal){
    try{
      ChatMessage savedMessage=chatService.saveMessage(orderId,principal.getName(),chatMessageDto.getContent());
      chatMessageDto.setId(savedMessage.getId());
      chatMessageDto.setSenderName(savedMessage.getSender().getName());
      chatMessageDto.setSenderId(savedMessage.getSender().getId());
      chatMessageDto.setTimestamp(savedMessage.getTimestamp());
      chatMessageDto.setStatus(savedMessage.getStatus()==null?MessageStatus.SENT:savedMessage.getStatus());
      messagingTemplate.convertAndSend("/topic/orders/"+orderId,chatMessageDto);
    }catch(IllegalStateException e){
      messagingTemplate.convertAndSendToUser(principal.getName(),"/queue/errors",e.getMessage());
    }
  }
  @GetMapping("/api/chat/{orderId}")
  public ResponseEntity<List<ChatMessageDto>> getChatHistory(@PathVariable UUID orderId,Principal principal){
    UUID readerId=chatService.markDelivered(orderId,principal.getName());
    if(readerId!=null){
      messagingTemplate.convertAndSend("/topic/orders/"+orderId+"/status",Map.of("status",MessageStatus.DELIVERED.name(),"readerId",readerId));
    }
    return ResponseEntity.ok(chatService.getChatHistory(orderId,principal.getName()));
  }
  @PostMapping("/api/chat/{orderId}/delivered")
  public ResponseEntity markDelivered(@PathVariable UUID orderId,Principal principal){
    UUID readerId=chatService.markDelivered(orderId,principal.getName());
    if(readerId!=null){
      messagingTemplate.convertAndSend("/topic/orders/"+orderId+"/status",Map.of("status",MessageStatus.DELIVERED.name(),"readerId",readerId));
    }
    return ResponseEntity.ok(Map.of("status",MessageStatus.DELIVERED.name()));
  }
  @PostMapping("/api/chat/{orderId}/seen")
  public ResponseEntity markSeen(@PathVariable UUID orderId,Principal principal){
    UUID readerId=chatService.markSeen(orderId,principal.getName());
    if(readerId!=null){
      messagingTemplate.convertAndSend("/topic/orders/"+orderId+"/status",Map.of("status",MessageStatus.SEEN.name(),"readerId",readerId));
    }
    return ResponseEntity.ok(Map.of("status",MessageStatus.SEEN.name()));
  }
}
