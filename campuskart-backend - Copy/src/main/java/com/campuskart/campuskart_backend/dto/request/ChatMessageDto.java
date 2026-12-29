package com.campuskart.campuskart_backend.dto.request;
import com.campuskart.campuskart_backend.entity.MessageStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.UUID;
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ChatMessageDto{
  private UUID id;
  private String content;
  private String senderName;
  private UUID senderId;
  private LocalDateTime timestamp;
  private MessageStatus status;
}
