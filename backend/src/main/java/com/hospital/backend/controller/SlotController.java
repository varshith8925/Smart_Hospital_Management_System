package com.hospital.backend.controller;

import com.hospital.backend.dto.request.WorkingHoursRequest;
import com.hospital.backend.dto.response.SlotResponse;
import com.hospital.backend.dto.response.DoctorAvailabilityResponse;
import com.hospital.backend.dto.response.WorkingHoursResponse;
import com.hospital.backend.service.SlotService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/doctors/{doctorId}")
public class SlotController {

    private final SlotService slotService;

    public SlotController(SlotService slotService) {
        this.slotService = slotService;
    }

    @GetMapping("/working-hours")
    public List<WorkingHoursResponse> getWorkingHours(@PathVariable Long doctorId) {
        return slotService.getWorkingHours(doctorId);
    }

    @PostMapping("/working-hours")
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR')")
    public ResponseEntity<WorkingHoursResponse> addWorkingHours(
            @PathVariable Long doctorId,
            @Valid @RequestBody WorkingHoursRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (userDetails.getAuthorities().stream()
                .noneMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))) {
            slotService.verifyDoctorOwnership(doctorId, userDetails.getUsername());
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(slotService.addWorkingHours(doctorId, request));
    }

    @DeleteMapping("/working-hours/{workingHoursId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR')")
    public ResponseEntity<Void> deleteWorkingHours(
            @PathVariable Long doctorId,
            @PathVariable Long workingHoursId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (userDetails.getAuthorities().stream()
                .noneMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))) {
            slotService.verifyDoctorOwnership(doctorId, userDetails.getUsername());
        }
        slotService.deleteWorkingHours(doctorId, workingHoursId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/slots")
    public DoctorAvailabilityResponse getAvailableSlots(
            @PathVariable Long doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        List<SlotResponse> slots = slotService.getAvailableSlots(doctorId, date);
        boolean onLeave = slots.isEmpty()
                && slotService.isDoctorOnApprovedLeave(doctorId, date);
        return new DoctorAvailabilityResponse(doctorId, date, onLeave, slots);
    }
}
