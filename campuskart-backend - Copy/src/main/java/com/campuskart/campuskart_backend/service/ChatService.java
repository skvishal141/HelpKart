package com.campuskart.campuskart_backend.service;
import com.campuskart.campuskart_backend.dto.request.ChatMessageDto;
import com.campuskart.campuskart_backend.entity.ChatMessage;
import com.campuskart.campuskart_backend.entity.MessageStatus;
import com.campuskart.campuskart_backend.entity.Order;
import com.campuskart.campuskart_backend.entity.OrderStatus;
import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.repository.ChatMessageRepository;
import com.campuskart.campuskart_backend.repository.OrderRepository;
import com.campuskart.campuskart_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
@Service
@RequiredArgsConstructor
public class ChatService{
  private final OrderRepository orderRepository;
  private final UserRepository userRepository;
  private final ChatMessageRepository chatMessageRepository;
  private final PushNotificationService pushNotificationService;
  public ChatMessage saveMessage(UUID orderId,String senderEmail,String content){
    Order order=orderRepository.findById(orderId).orElseThrow(()->new RuntimeException("Order not found"));
    if(!canChat(order)){
      throw new IllegalStateException("Chat is closed for this order.");
    }
    User sender=userRepository.findByEmail(senderEmail).orElseThrow(()->new RuntimeException("User not found"));
    boolean isConsumer=order.getConsumer().getId().equals(sender.getId());
    boolean isSupplier=order.getSupplier()!=null&&order.getSupplier().getId().equals(sender.getId());
    if(!isConsumer&&!isSupplier){
      throw new SecurityException("Unauthorized to send messages in this chat");
    }
    ChatMessage message=ChatMessage.builder().order(order).sender(sender).content(content).status(MessageStatus.SENT).build();
    ChatMessage saved=chatMessageRepository.save(message);
    User receiver=isConsumer?order.getSupplier():order.getConsumer();
    if(receiver!=null){
      pushNotificationService.notifyNewChatMessage(receiver.getEmail(),sender.getName(),saved.getContent(),order.getId().toString());
    }
    return saved;
  }
  public List<ChatMessageDto> getChatHistory(UUID orderId,String email){
    Order order=orderRepository.findById(orderId).orElseThrow(()->new RuntimeException("Order not found"));
    User user=verifyParticipant(order,email);
    return chatMessageRepository.findByOrderIdOrderByTimestampAsc(orderId).stream()
      .map(msg->ChatMessageDto.builder()
        .id(msg.getId())
        .content(msg.getContent())
        .senderName(msg.getSender().getName())
        .senderId(msg.getSender().getId())
        .timestamp(msg.getTimestamp())
        .status(msg.getStatus()==null?MessageStatus.SENT:msg.getStatus())
        .build())
      .collect(Collectors.toList());
  }
  @Transactional
  public UUID markDelivered(UUID orderId,String email){
    Order order=orderRepository.findById(orderId).orElseThrow(()->new RuntimeException("Order not found"));
    User user=verifyParticipant(order,email);
    int updated=chatMessageRepository.markAsDelivered(orderId,user.getId(),MessageStatus.SENT,MessageStatus.DELIVERED);
    return updated>0?user.getId():null;
  }
  @Transactional
  public UUID markSeen(UUID orderId,String email){
    Order order=orderRepository.findById(orderId).orElseThrow(()->new RuntimeException("Order not found"));
    User user=verifyParticipant(order,email);
    int updated=chatMessageRepository.markAsSeen(orderId,user.getId(),MessageStatus.SEEN);
    return updated>0?user.getId():null;
  }
  private User verifyParticipant(Order order,String email){
    User user=userRepository.findByEmail(email).orElseThrow(()->new RuntimeException("User not found"));
    if(!order.getConsumer().getId().equals(user.getId())&&(order.getSupplier()==null||!order.getSupplier().getId().equals(user.getId()))){
      throw new SecurityException("Unauthorized to access this chat");
    }
    return user;
  }
  private boolean canChat(Order order){
    if(order.getStatus()==OrderStatus.ACCEPTED||order.getStatus()==OrderStatus.PURCHASED){
      return true;
    }
    if(order.getStatus()==OrderStatus.DELIVERED&&order.getDeliveredAt()!=null){
      return LocalDateTime.now().isBefore(order.getDeliveredAt().plusHours(24));
    }
    return false;
  }
}
