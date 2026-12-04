package com.campuskart.campuskart_backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping({"/", "/health"})
    public String health() {
        return "HelpKart Backend is UP";
    }
}
