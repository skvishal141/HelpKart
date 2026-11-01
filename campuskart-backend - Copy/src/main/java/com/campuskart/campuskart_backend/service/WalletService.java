package com.campuskart.campuskart_backend.service;

import com.campuskart.campuskart_backend.entity.Order;
import com.campuskart.campuskart_backend.entity.TransactionType;
import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.entity.Wallet;
import com.campuskart.campuskart_backend.entity.WalletTransaction;
import com.campuskart.campuskart_backend.repository.WalletRepository;
import com.campuskart.campuskart_backend.repository.WalletTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;

    public Wallet getOrCreateWallet(User user) {
        return walletRepository.findByUserId(user.getId())
                .orElseGet(() -> walletRepository.save(
                        Wallet.builder()
                                .user(user)
                                .balance(BigDecimal.ZERO)
                                .lockedEscrow(BigDecimal.ZERO)
                                .build()
                ));
    }

    @Transactional
    public void topUp(User user, BigDecimal amount) {
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Top-up amount must be greater than zero");
        }
        Wallet wallet = getOrCreateWallet(user);
        wallet.setBalance(wallet.getBalance().add(amount));
        walletRepository.save(wallet);

        recordTransaction(wallet, TransactionType.WALLET_TOPUP, amount, "Wallet loaded via payment gateway");
    }

    @Transactional
    public void holdEscrow(User consumer, BigDecimal escrowAmount, BigDecimal commission) {
        Wallet wallet = getOrCreateWallet(consumer);
        BigDecimal totalRequired = escrowAmount.add(commission);

        if (wallet.getBalance().compareTo(totalRequired) < 0) {
            throw new IllegalStateException("Insufficient wallet balance. Total required: ₹" + totalRequired);
        }

        wallet.setBalance(wallet.getBalance().subtract(totalRequired));
        wallet.setLockedEscrow(wallet.getLockedEscrow().add(escrowAmount));
        walletRepository.save(wallet);

        recordTransaction(wallet, TransactionType.ESCROW_LOCK, totalRequired, "Escrow and platform fee hold");
    }

    @Transactional
    public void settleSuccessfulDelivery(Order order) {
        Wallet consumerWallet = getOrCreateWallet(order.getConsumer());
        Wallet supplierWallet = getOrCreateWallet(order.getSupplier());

        // Release locked escrow from consumer
        consumerWallet.setLockedEscrow(consumerWallet.getLockedEscrow().subtract(order.getEscrowAmount()));
        walletRepository.save(consumerWallet);

        // Supplier receives: Escrow prepayment reimbursement + their delivery fee
        BigDecimal supplierEarnings = order.getEscrowAmount().add(
                order.getSupplierDeliveryFee() != null ? order.getSupplierDeliveryFee() : BigDecimal.ZERO
        );

        supplierWallet.setBalance(supplierWallet.getBalance().add(supplierEarnings));
        walletRepository.save(supplierWallet);

        recordTransaction(supplierWallet, TransactionType.DELIVERY_EARNING, supplierEarnings,
                "Payout for delivery order #" + order.getId().toString().substring(0, 8));
    }
    @Transactional
    public void refundEscrow(Order order) {
        Wallet consumerWallet = getOrCreateWallet(order.getConsumer());

        // Return locked escrow back to consumer's available balance
        consumerWallet.setLockedEscrow(consumerWallet.getLockedEscrow().subtract(order.getEscrowAmount()));
        consumerWallet.setBalance(consumerWallet.getBalance().add(order.getEscrowAmount()));
        walletRepository.save(consumerWallet);

        recordTransaction(consumerWallet, TransactionType.ESCROW_REFUND, order.getEscrowAmount(),
                "Escrow refunded for cancelled order #" + order.getId().toString().substring(0, 8));
    }
    private void recordTransaction(Wallet wallet, TransactionType type, BigDecimal amount, String description) {
        transactionRepository.save(
                WalletTransaction.builder()
                        .wallet(wallet)
                        .type(type)
                        .amount(amount)
                        .description(description)
                        .build()
        );
    }
}