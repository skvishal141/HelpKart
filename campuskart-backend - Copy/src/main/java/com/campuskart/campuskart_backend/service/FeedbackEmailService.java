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
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;
@Service
public class FeedbackEmailService{
  public enum Result{SENT,INVALID,RATE_LIMITED,DAILY_CAP,FAILED}
  private static final int MIN_LEN=5;
  private static final int MAX_LEN=1000;
  private static final int MAX_DAILY_MESSAGES=100;
  private static final Duration COOLDOWN=Duration.ofMinutes(5);
  private static final ZoneId IST=ZoneId.of("Asia/Kolkata");
  private static final DateTimeFormatter IST_FMT=DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");
  private static final Pattern CONTROL_CHARS=Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]");
  private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
  private final ObjectMapper mapper;
  private final ConcurrentHashMap<String,Instant> lastSent=new ConcurrentHashMap<>();
  private LocalDate currentDay=LocalDate.now(IST);
  private final AtomicInteger dailyCount=new AtomicInteger(0);
  @Value("${TELEGRAM_BOT_TOKEN:}")
  private String telegramBotToken;
  @Value("${TELEGRAM_CHAT_ID:}")
  private String telegramChatId;
  public FeedbackEmailService(ObjectMapper mapper){
    this.mapper=mapper;
  }
  public Result sendFeedback(String senderEmail,String rawMessage){
    String cleanText=CONTROL_CHARS.matcher(rawMessage==null?"":rawMessage).replaceAll("").trim();
    if(cleanText.length()<MIN_LEN||cleanText.length()>MAX_LEN)return Result.INVALID;
    String safeSender=senderEmail==null?"":senderEmail.replaceAll("[\\r\\n]","").trim();
    Instant now=Instant.now();
    LocalDate sentDay=LocalDate.now(IST);
    if(lastSent.size()>500)lastSent.values().removeIf(t->t.plus(COOLDOWN).isBefore(now));
    synchronized(this){
      if(!sentDay.equals(currentDay)){
        currentDay=sentDay;
        dailyCount.set(0);
      }
      if(dailyCount.get()>=MAX_DAILY_MESSAGES)return Result.DAILY_CAP;
      Instant prev=lastSent.get(safeSender);
      if(prev!=null&&prev.plus(COOLDOWN).isAfter(now))return Result.RATE_LIMITED;
      lastSent.put(safeSender,now);
      dailyCount.incrementAndGet();
    }
    String token=telegramBotToken==null?"":telegramBotToken.trim();
    String chatId=telegramChatId==null?"":telegramChatId.trim();
    if(token.isBlank()||chatId.isBlank()){
      rollback(safeSender,now,sentDay);
      System.err.println("Telegram feedback skipped: missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID");
      return Result.FAILED;
    }
    try{
      String body="HelpKart Feedback\nFrom: "+(safeSender.isEmpty()?"Authenticated User":safeSender)+"\nSent (IST): "+IST_FMT.format(now.atZone(IST))+"\n\n"+cleanText;
      Map<String,Object> payload=new LinkedHashMap<>();
      payload.put("chat_id",chatId);
      payload.put("text",body);
      payload.put("link_preview_options",Map.of("is_disabled",true));
      String json=mapper.writeValueAsString(payload);
      HttpRequest req=HttpRequest.newBuilder()
        .uri(URI.create("https://api.telegram.org/bot"+token+"/sendMessage"))
        .timeout(Duration.ofSeconds(10))
        .header("Content-Type","application/json")
        .header("Accept","application/json")
        .POST(HttpRequest.BodyPublishers.ofString(json,StandardCharsets.UTF_8))
        .build();
      HttpResponse<String> resp=client.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
      if(resp.statusCode()>=200&&resp.statusCode()<300)return Result.SENT;
      System.err.println("Telegram feedback failed: HTTP "+resp.statusCode());
      rollback(safeSender,now,sentDay);
      return Result.FAILED;
    }catch(Exception ex){
      System.err.println("Telegram feedback error: "+ex.getClass().getSimpleName());
      rollback(safeSender,now,sentDay);
      return Result.FAILED;
    }
  }
  private void rollback(String sender,Instant sentAt,LocalDate sentDay){
    synchronized(this){
      lastSent.remove(sender,sentAt);
      if(sentDay.equals(currentDay)&&dailyCount.get()>0)dailyCount.decrementAndGet();
    }
  }
}
