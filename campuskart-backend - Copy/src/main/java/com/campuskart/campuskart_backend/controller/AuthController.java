package com.campuskart.campuskart_backend.controller;

import com.campuskart.campuskart_backend.dto.request.AuthenticationRequest;
import com.campuskart.campuskart_backend.dto.request.RegisterRequest;
import com.campuskart.campuskart_backend.dto.response.AuthenticationResponse;
import com.campuskart.campuskart_backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthenticationResponse> register(@RequestBody RegisterRequest request){
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthenticationResponse> authenticate(@RequestBody AuthenticationRequest request){
        return ResponseEntity.ok(authService.authenticate(request));
    }

    @PostMapping("/google")
    public ResponseEntity<AuthenticationResponse> googleLogin(@RequestBody Map<String,String> body){
        return ResponseEntity.ok(authService.authenticateWithGoogle(body.get("token")));
    }
}
