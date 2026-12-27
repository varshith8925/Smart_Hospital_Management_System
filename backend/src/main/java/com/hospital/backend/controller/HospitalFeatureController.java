package com.hospital.backend.controller;

import com.hospital.backend.dto.request.AppointmentCheckoutRequest;
import com.hospital.backend.dto.request.DoctorAppointmentStatusRequest;
import com.hospital.backend.dto.request.PrescriptionIssueRequest;
import com.hospital.backend.dto.response.AppointmentCheckoutResponse;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.dto.response.IssuedPrescriptionResponse;
import com.hospital.backend.dto.response.MedicalHistoryAggregateResponse;
import com.hospital.backend.service.HospitalFeatureService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class HospitalFeatureController {
    private final HospitalFeatureService featureService;

    public HospitalFeatureController(HospitalFeatureService featureService) {
        this.featureService = featureService;
    }

    @PostMapping("/api/appointments/{appointmentId}/pay")
    @PreAuthorize("hasRole('PATIENT')")
    public AppointmentCheckoutResponse pay(
            @PathVariable Long appointmentId,
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody AppointmentCheckoutRequest request
    ) {
        return featureService.checkout(appointmentId, userDetails.getUsername(), request);
    }

    @GetMapping("/api/patient/prescriptions")
    @PreAuthorize("hasRole('PATIENT')")
    public List<IssuedPrescriptionResponse> getPatientPrescriptions(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return featureService.getPatientPrescriptions(userDetails.getUsername());
    }

    @PostMapping("/api/doctor/prescriptions")
    @PreAuthorize("hasRole('DOCTOR')")
    @ResponseStatus(HttpStatus.CREATED)
    public IssuedPrescriptionResponse issuePrescription(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody PrescriptionIssueRequest request
    ) {
        return featureService.issuePrescription(userDetails.getUsername(), request);
    }

    @GetMapping("/api/doctor/patients/{patientId}/history")
    @PreAuthorize("hasRole('DOCTOR')")
    public MedicalHistoryAggregateResponse getMedicalHistory(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long patientId
    ) {
        return featureService.getMedicalHistory(userDetails.getUsername(), patientId);
    }

    @PutMapping("/api/doctor/appointments/{appointmentId}/status")
    @PreAuthorize("hasRole('DOCTOR')")
    public AppointmentResponse updateDoctorStatus(
            @PathVariable Long appointmentId,
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody DoctorAppointmentStatusRequest request
    ) {
        return featureService.updateDoctorStatus(
                appointmentId,
                userDetails.getUsername(),
                request
        );
    }
}
