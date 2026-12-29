package com.campuskart.campuskart_backend.service;

import com.campuskart.campuskart_backend.dto.request.AuthenticationRequest;
import com.campuskart.campuskart_backend.dto.request.RegisterRequest;
import com.campuskart.campuskart_backend.dto.response.AuthenticationResponse;
import com.campuskart.campuskart_backend.entity.Role;
import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.repository.UserRepository;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Value("${google.client.id}")
    private String googleClientId;

    public AuthenticationResponse register(RegisterRequest request){
        var user=User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phoneNumber(request.getPhoneNumber())
                .role(Role.USER)
                .build();
        repository.save(user);
        var jwtToken=jwtService.generateToken(user);
        return AuthenticationResponse.builder()
                .token(jwtToken)
                .build();
    }

    public AuthenticationResponse authenticate(AuthenticationRequest request){
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );
        var user=repository.findByEmail(request.getEmail())
                .orElseThrow(()->new RuntimeException("User not found with email: "+request.getEmail()));
        var jwtToken=jwtService.generateToken(user);
        return AuthenticationResponse.builder()
                .token(jwtToken)
                .build();
    }

    public AuthenticationResponse authenticateWithGoogle(String token){
        if(token==null||token.isBlank()){
            throw new IllegalArgumentException("Missing Google token");
        }
        try{
            GoogleIdTokenVerifier verifier=new GoogleIdTokenVerifier.Builder(new NetHttpTransport(),GsonFactory.getDefaultInstance())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();
            GoogleIdToken idToken=verifier.verify(token);
            if(idToken==null){
                throw new IllegalArgumentException("Invalid Google token");
            }
            GoogleIdToken.Payload payload=idToken.getPayload();
            String email=payload.getEmail();
            String name=(String)payload.get("name");
            User user=repository.findByEmail(email).orElseGet(()->{
                User newUser=User.builder()
                        .email(email)
                        .name(name!=null?name:email.split("@")[0])
                        .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                        .role(Role.USER)
                        .emailVerified(true)
                        .build();
                return repository.save(newUser);
            });
            var jwtToken=jwtService.generateToken(user);
            return AuthenticationResponse.builder()
                    .token(jwtToken)
                    .build();
        }catch(Exception e){
            throw new RuntimeException("Google authentication failed",e);
        }
    }
}
