package com.campuskart.campuskart_backend.controller;

import com.campuskart.campuskart_backend.dto.request.TopUpRequest;
import com.campuskart.campuskart_backend.dto.response.WalletResponse;
import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.entity.Wallet;
import com.campuskart.campuskart_backend.entity.WalletTransaction;
import com.campuskart.campuskart_backend.repository.UserRepository;
import com.campuskart.campuskart_backend.repository.WalletTransactionRepository;
import com.campuskart.campuskart_backend.service.WalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/wallet")
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;
    private final UserRepository userRepository;
    private final WalletTransactionRepository transactionRepository; // <-- Added private final here

    @GetMapping
    public ResponseEntity<WalletResponse> getWallet(Principal principal) {
        User user = getUser(principal.getName());
        Wallet wallet = walletService.getOrCreateWallet(user);
        return ResponseEntity.ok(mapToResponse(wallet));
    }

    @PostMapping("/topup")
    public ResponseEntity<WalletResponse> topUp(
            @RequestBody TopUpRequest request,
            Principal principal
    ) {
        User user = getUser(principal.getName());
        walletService.topUp(user, request.getAmount());
        Wallet updatedWallet = walletService.getOrCreateWallet(user);
        return ResponseEntity.ok(mapToResponse(updatedWallet));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<WalletTransaction>> getWalletTransactions(Principal principal) {
        User user = getUser(principal.getName());
        Wallet wallet = walletService.getOrCreateWallet(user);
        List<WalletTransaction> transactions = transactionRepository.findByWalletIdOrderByCreatedAtDesc(wallet.getId());
        return ResponseEntity.ok(transactions);
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private WalletResponse mapToResponse(Wallet wallet) {
        return WalletResponse.builder()
                .id(wallet.getId())
                .balance(wallet.getBalance())
                .lockedEscrow(wallet.getLockedEscrow())
                .build();
    }
}