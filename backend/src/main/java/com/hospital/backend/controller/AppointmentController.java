package com.hospital.backend.controller;

import com.hospital.backend.dto.request.BookAppointmentRequest;
import com.hospital.backend.dto.request.RescheduleAppointmentRequest;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<AppointmentResponse> bookAppointment(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody BookAppointmentRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appointmentService.bookAppointment(userDetails.getUsername(), request, idempotencyKey));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public List<AppointmentResponse> getMyPatientAppointments(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) AppointmentStatus status
    ) {
        return appointmentService.getMyPatientAppointments(userDetails.getUsername(), status);
    }

    @GetMapping("/doctor/my")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<AppointmentResponse> getMyDoctorAppointments(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return appointmentService.getMyDoctorAppointments(userDetails.getUsername());
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasRole('PATIENT')")
    public AppointmentResponse cancelAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return appointmentService.cancelAppointment(id, userDetails.getUsername());
    }

    @PatchMapping("/{id}/reschedule")
    @PreAuthorize("hasRole('PATIENT')")
    public AppointmentResponse rescheduleAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody RescheduleAppointmentRequest request
    ) {
        return appointmentService.rescheduleAppointment(id, userDetails.getUsername(), request);
    }

    @PatchMapping("/{id}/complete")
    @PreAuthorize("hasRole('DOCTOR')")
    public AppointmentResponse completeAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return appointmentService.completeAppointment(id, userDetails.getUsername());
    }
}
