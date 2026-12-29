package com.campuskart.campuskart_backend.config;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import java.io.ByteArrayInputStream;
import java.util.Base64;
@Configuration
public class FirebaseConfig{
  @Value("${FIREBASE_SERVICE_ACCOUNT_B64:}")
  private String serviceAccountB64;
  @PostConstruct
  public void init(){
    if(serviceAccountB64==null||serviceAccountB64.isBlank())return;
    if(!FirebaseApp.getApps().isEmpty())return;
    try{
      byte[] decoded=Base64.getMimeDecoder().decode(serviceAccountB64.trim());
      FirebaseOptions options=FirebaseOptions.builder()
        .setCredentials(GoogleCredentials.fromStream(new ByteArrayInputStream(decoded)))
        .build();
      FirebaseApp.initializeApp(options);
      System.out.println("Firebase initialized successfully");
    }catch(Exception ex){
      System.err.println("Firebase init failed: "+ex.getClass().getSimpleName());
    }
  }
}
