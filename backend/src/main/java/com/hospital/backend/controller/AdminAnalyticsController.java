package com.hospital.backend.controller;

import com.hospital.backend.dto.response.AdminDashBoardResponse;
import com.hospital.backend.service.AdminAnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAnalyticsController {

    private final AdminAnalyticsService adminAnalyticsService;

    public AdminAnalyticsController(AdminAnalyticsService adminAnalyticsService) {
        this.adminAnalyticsService = adminAnalyticsService;
    }

    @GetMapping("/dashboard")
    public AdminDashBoardResponse getDashboardStats() {
        return adminAnalyticsService.getDashboardStats();
    }

    @PatchMapping("/appointments/{id}/mark-paid")
    public ResponseEntity<String> markAppointmentPaid(@PathVariable Long id) {
        adminAnalyticsService.markAppointmentPaid(id);
        return ResponseEntity.ok("Appointment marked as PAID.");
    }
}
