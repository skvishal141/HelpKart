package com.campuskart.campuskart_backend.controller;
import com.campuskart.campuskart_backend.service.FeedbackEmailService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;
@RestController
@RequestMapping("/api/feedback")
public class FeedbackController{
  private final FeedbackEmailService feedbackEmailService;
  public FeedbackController(FeedbackEmailService feedbackEmailService){
    this.feedbackEmailService=feedbackEmailService;
  }
  public record FeedbackRequest(String message){}
  @PostMapping
  public ResponseEntity> submit(@RequestBody FeedbackRequest req,Authentication auth){
    if(auth==null||!auth.isAuthenticated()||"anonymousUser".equals(auth.getName()))return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message","Please log in to send feedback."));
    String raw=req==null||req.message()==null?"":req.message();
    FeedbackEmailService.Result res=feedbackEmailService.sendFeedback(auth.getName(),raw);
    return switch(res){
      case SENT->ResponseEntity.ok(Map.of("message","Thank you! Your feedback has been sent."));
      case INVALID->ResponseEntity.badRequest().body(Map.of("message","Enter between 5 and 1000 characters of plain text."));
      case RATE_LIMITED->ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("message","Please wait a few minutes before sending more feedback."));
      case DAILY_CAP->ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("message","Feedback limit reached for today. Please try again tomorrow."));
      case FAILED->ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message","Could not send feedback right now. Please try again later."));
    };
  }
}
