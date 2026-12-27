package com.hospital.backend.controller;

import com.hospital.backend.dto.request.ProfileUpdateRequest;
import com.hospital.backend.dto.response.PaymentHistoryResponse;
import com.hospital.backend.dto.response.ProfileResponse;
import com.hospital.backend.service.ProfileFeatureService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ProfileFeatureController {
    private final ProfileFeatureService profileService;

    public ProfileFeatureController(ProfileFeatureService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/profile")
    public ProfileResponse getProfile(@AuthenticationPrincipal UserDetails userDetails) {
        return profileService.getProfile(userDetails.getUsername());
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ProfileUpdateRequest request
    ) {
        return profileService.updateProfile(userDetails.getUsername(), request);
    }

    @GetMapping("/patient/payments")
    @PreAuthorize("hasRole('PATIENT')")
    public List<PaymentHistoryResponse> getPaymentHistory(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return profileService.getPaymentHistory(userDetails.getUsername());
    }
}
