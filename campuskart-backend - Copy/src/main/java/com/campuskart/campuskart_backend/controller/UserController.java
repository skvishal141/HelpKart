package com.campuskart.campuskart_backend.controller;

import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;

    @PatchMapping("/privacy")
    public ResponseEntity<String> updatePrivacy(@RequestBody Map<String, Boolean> request, Principal principal) {
        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (request.containsKey("isPhoneVisible")) {
            user.setPhoneVisible(request.get("isPhoneVisible"));
            userRepository.save(user);
        }
        return ResponseEntity.ok("Privacy settings updated");
    }
}