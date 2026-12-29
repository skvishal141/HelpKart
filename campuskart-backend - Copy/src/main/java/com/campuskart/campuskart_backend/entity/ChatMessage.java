package com.campuskart.campuskart_backend.entity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;
import java.util.UUID;
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name="chat_messages")
public class ChatMessage{
  @Id
  @GeneratedValue(strategy=GenerationType.UUID)
  private UUID id;
  @ManyToOne(fetch=FetchType.LAZY)
  @JoinColumn(name="order_id",nullable=false)
  private Order order;
  @ManyToOne(fetch=FetchType.LAZY)
  @JoinColumn(name="sender_id",nullable=false)
  private User sender;
  @Column(nullable=false)
  private String content;
  @CreationTimestamp
  private LocalDateTime timestamp;
  @Enumerated(EnumType.STRING)
  @Builder.Default
  @Column(name="status",length=20)
  private MessageStatus status=MessageStatus.SENT;
  @PrePersist
  public void prePersist(){
    if(this.status==null)this.status=MessageStatus.SENT;
  }
}
