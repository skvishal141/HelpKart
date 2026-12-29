package com.campuskart.campuskart_backend.service;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;
@Service
public class FeedbackEmailService{
  public enum Result{SENT,INVALID,RATE_LIMITED,DAILY_CAP,FAILED}
  private static final int MIN_LEN=5;
  private static final int MAX_LEN=1000;
  private static final int MAX_DAILY_EMAILS=50;
  private static final Duration COOLDOWN=Duration.ofMinutes(5);
  private static final ZoneId IST=ZoneId.of("Asia/Kolkata");
  private static final Pattern CONTROL_CHARS=Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]");
  private static final Pattern EMAIL_PATTERN=Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
  private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
  private final ObjectMapper mapper;
  private final ConcurrentHashMap<String,Instant> lastSent=new ConcurrentHashMap<>();
  private LocalDate currentDay=LocalDate.now(IST);
  private final AtomicInteger dailyCount=new AtomicInteger(0);
  @Value("${BREVO_API_KEY:}")
  private String brevoApiKey;
  @Value("${MAIL_FROM:}")
  private String mailFrom;
  @Value("${FEEDBACK_TO_EMAIL:}")
  private String feedbackToEmail;
  public FeedbackEmailService(ObjectMapper mapper){
    this.mapper=mapper;
  }
  public Result sendFeedback(String senderEmail,String rawMessage){
    String cleanText=CONTROL_CHARS.matcher(rawMessage==null?"":rawMessage).replaceAll("").trim();
    if(cleanText.length()<MIN_LEN||cleanText.length()>MAX_LEN)return Result.INVALID;
    String safeSender=senderEmail==null?"":senderEmail.replaceAll("[\\r\\n]","").trim();
    Instant now=Instant.now();
    if(lastSent.size()>500)lastSent.entrySet().removeIf(e->e.getValue().plus(COOLDOWN).isBefore(now));
    synchronized(this){
      LocalDate today=LocalDate.now(IST);
      if(!today.equals(currentDay)){
        currentDay=today;
        dailyCount.set(0);
      }
      if(dailyCount.get()>=MAX_DAILY_EMAILS)return Result.DAILY_CAP;
      Instant prev=lastSent.get(safeSender);
      if(prev!=null&&prev.plus(COOLDOWN).isAfter(now))return Result.RATE_LIMITED;
      lastSent.put(safeSender,now);
      dailyCount.incrementAndGet();
    }
    if(brevoApiKey.isBlank()||mailFrom.isBlank()||feedbackToEmail.isBlank()){
      rollback(safeSender,now);
      return Result.FAILED;
    }
    try{
      Map<String,Object> payload=new LinkedHashMap<>();
      payload.put("sender",Map.of("email",mailFrom,"name","HelpKart Feedback"));
      payload.put("to",List.of(Map.of("email",feedbackToEmail)));
      if(EMAIL_PATTERN.matcher(safeSender).matches())payload.put("replyTo",Map.of("email",safeSender));
      payload.put("subject","HelpKart Feedback");
      payload.put("textContent","From: "+(safeSender.isEmpty()?"Authenticated User":safeSender)+"\nSent (IST): "+now.atZone(IST)+"\n\n"+cleanText);
      String json=mapper.writeValueAsString(payload);
      HttpRequest req=HttpRequest.newBuilder()
        .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
        .timeout(Duration.ofSeconds(10))
        .header("api-key",brevoApiKey)
        .header("Content-Type","application/json")
        .header("Accept","application/json")
        .POST(HttpRequest.BodyPublishers.ofString(json,StandardCharsets.UTF_8))
        .build();
      HttpResponse<String> resp=client.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
      if(resp.statusCode()>=200&&resp.statusCode()<300)return Result.SENT;
      rollback(safeSender,now);
      return Result.FAILED;
    }catch(Exception ex){
      rollback(safeSender,now);
      return Result.FAILED;
    }
  }
  private void rollback(String sender,Instant sentAt){
    synchronized(this){
      lastSent.remove(sender,sentAt);
      if(dailyCount.get()>0)dailyCount.decrementAndGet();
    }
  }
}
