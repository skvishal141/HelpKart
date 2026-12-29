package com.campuskart.campuskart_backend.repository;
import com.campuskart.campuskart_backend.entity.ChatMessage;
import com.campuskart.campuskart_backend.entity.MessageStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;
@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage,UUID>{
  List<ChatMessage> findByOrderIdOrderByTimestampAsc(UUID orderId);
  @Modifying(clearAutomatically=true,flushAutomatically=true)
  @Query("UPDATE ChatMessage m SET m.status=:delivered WHERE m.order.id=:orderId AND m.sender.id!=:readerId AND (m.status=:sent OR m.status IS NULL)")
  int markAsDelivered(@Param("orderId") UUID orderId,@Param("readerId") UUID readerId,@Param("sent") MessageStatus sent,@Param("delivered") MessageStatus delivered);
  @Modifying(clearAutomatically=true,flushAutomatically=true)
  @Query("UPDATE ChatMessage m SET m.status=:seen WHERE m.order.id=:orderId AND m.sender.id!=:readerId AND (m.status!=:seen OR m.status IS NULL)")
  int markAsSeen(@Param("orderId") UUID orderId,@Param("readerId") UUID readerId,@Param("seen") MessageStatus seen);
}
