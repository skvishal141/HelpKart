package com.campuskart.campuskart_backend.service;
import com.campuskart.campuskart_backend.entity.DeviceToken;
import com.campuskart.campuskart_backend.repository.DeviceTokenRepository;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.AndroidConfig;
import com.google.firebase.messaging.AndroidNotification;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.WebpushConfig;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
@Service
public class PushNotificationService{
  private final DeviceTokenRepository repo;
  public PushNotificationService(DeviceTokenRepository repo){
    this.repo=repo;
  }
  @Transactional
  public void registerToken(String userEmail,String token){
    if(userEmail==null||userEmail.isBlank()||token==null||token.isBlank())return;
    String cleanEmail=userEmail.trim().toLowerCase();
    String cleanToken=token.trim();
    if(cleanToken.length()>512)return;
    DeviceToken entity=repo.findByToken(cleanToken).orElseGet(()->new DeviceToken(cleanEmail,cleanToken));
    entity.setUserEmail(cleanEmail);
    entity.setUpdatedAt(Instant.now());
    repo.save(entity);
  }
  @Transactional
  public void unregisterToken(String token){
    if(token==null||token.isBlank())return;
    repo.deleteByToken(token.trim());
  }
  @Async
  public void notifyOrderAccepted(String requesterEmail,String runnerName,String itemTitle){
    String name=(runnerName==null||runnerName.isBlank())?"A traveller":runnerName;
    String title="Request Accepted";
    String body=name+" accepted your request"+(itemTitle!=null&&!itemTitle.isBlank()?" ("+itemTitle+")":"")+".";
    sendToUser(requesterEmail,title,body,"/app/requests","order-accepted");
  }
  @Async
  public void notifyOrderCancelled(String targetEmail,String cancelledByName,String itemTitle){
    String name=(cancelledByName==null||cancelledByName.isBlank())?"A user":cancelledByName;
    String title="Request Cancelled";
    String body=name+" cancelled the request"+(itemTitle!=null&&!itemTitle.isBlank()?" ("+itemTitle+")":"")+".";
    sendToUser(targetEmail,title,body,"/app/requests","order-cancelled");
  }
  @Async
  public void notifyNewChatMessage(String receiverEmail,String senderName,String previewText,String orderId){
    String name=(senderName==null||senderName.isBlank())?"Someone":senderName;
    String text=previewText==null?"":previewText.trim();
    if(text.length()>90)text=text.substring(0,87)+"...";
    String title="New message from "+name;
    String body=text.isEmpty()?"Tap to view message":text;
    String tag="chat-"+(orderId==null?"general":orderId);
    sendToUser(receiverEmail,title,body,"/app/chats",tag);
  }
  private void sendToUser(String userEmail,String title,String body,String url,String tag){
    if(FirebaseApp.getApps().isEmpty()||userEmail==null||userEmail.isBlank())return;
    List<DeviceToken> tokens=repo.findByUserEmail(userEmail.trim().toLowerCase());
    for(DeviceToken dt:tokens){
      try{
        Message msg=Message.builder()
          .setToken(dt.getToken())
          .putData("title",title)
          .putData("body",body)
          .putData("url",url)
          .putData("tag",tag)
          .setWebpushConfig(WebpushConfig.builder().putHeader("Urgency","high").build())
          .setAndroidConfig(AndroidConfig.builder()
            .setPriority(AndroidConfig.Priority.HIGH)
            .setNotification(AndroidNotification.builder().setTitle(title).setBody(body).setTag(tag).build())
            .build())
          .build();
        FirebaseMessaging.getInstance().send(msg);
      }catch(FirebaseMessagingException ex){
        MessagingErrorCode code=ex.getMessagingErrorCode();
        if(code==MessagingErrorCode.UNREGISTERED||code==MessagingErrorCode.INVALID_ARGUMENT){
          repo.delete(dt);
        }
      }catch(Exception ignored){}
    }
  }
}
