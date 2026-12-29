package com.campuskart.campuskart_backend.controller;
import com.campuskart.campuskart_backend.service.PushNotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;
@RestController
@RequestMapping("/api/push")
public class PushController{
  private final PushNotificationService pushService;
  public PushController(PushNotificationService pushService){
    this.pushService=pushService;
  }
  public record TokenRequest(String token){}
  @PostMapping("/register")
  public ResponseEntity register(@RequestBody TokenRequest req,Authentication auth){
    if(auth==null||!auth.isAuthenticated()||"anonymousUser".equals(auth.getName()))return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message","Unauthorized"));
    if(req==null||req.token()==null||req.token().isBlank()||req.token().trim().length()>512)return ResponseEntity.badRequest().body(Map.of("message","Invalid token"));
    pushService.registerToken(auth.getName(),req.token());
    return ResponseEntity.ok(Map.of("message","Registered"));
  }
  @PostMapping("/unregister")
  public ResponseEntity unregister(@RequestBody TokenRequest req){
    if(req!=null&&req.token()!=null&&!req.token().isBlank())pushService.unregisterToken(req.token());
    return ResponseEntity.ok(Map.of("message","Unregistered"));
  }
}
