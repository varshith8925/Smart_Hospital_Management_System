package com.hospital.backend.dto.response;

import java.time.LocalDate;
import java.util.List;

public record IssuedPrescriptionResponse(
        Long prescriptionId,
        Long appointmentId,
        LocalDate appointmentDate,
        String doctorName,
        String diagnosis,
        String notes,
        List<IssuedMedicineResponse> items
) {
    public record IssuedMedicineResponse(
            String medicineName,
            String dosage,
            String frequency,
            Integer durationDays
    ) {}
}
