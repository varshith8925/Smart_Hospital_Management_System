package com.hospital.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public record PrescriptionIssueRequest(
        @NotNull(message = "Appointment ID is required")
        Long appointmentId,
        @NotBlank(message = "Diagnosis is required")
        String diagnosis,
        String notes,
        @NotEmpty(message = "At least one medicine is required")
        List<@Valid MedicineRequest> items
) {
    public record MedicineRequest(
            @NotBlank String medicineName,
            @NotBlank String dosage,
            @NotBlank String frequency,
            @NotNull @Positive Integer durationDays
    ) {}
}
