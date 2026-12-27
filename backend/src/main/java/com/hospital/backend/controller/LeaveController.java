package com.hospital.backend.controller;

import com.hospital.backend.dto.request.LeaveRequestDto;
import com.hospital.backend.dto.request.ReviewLeaveRequest;
import com.hospital.backend.dto.response.LeaveResponse;
import com.hospital.backend.service.LeaveService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<LeaveResponse> applyLeave(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody LeaveRequestDto request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(leaveService.applyLeave(userDetails.getUsername(), request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<LeaveResponse> getMyLeaves(@AuthenticationPrincipal UserDetails userDetails) {
        return leaveService.getMyLeaves(userDetails.getUsername());
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public List<LeaveResponse> getAllLeaves() {
        return leaveService.getAllLeavesForAdmin();
    }

    @PatchMapping("/admin/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public LeaveResponse reviewLeave(
            @PathVariable Long id,
            @Valid @RequestBody ReviewLeaveRequest request
    ) {
        return leaveService.reviewLeave(id, request);
    }
}
