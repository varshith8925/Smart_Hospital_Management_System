package com.hospital.backend.dto.response;

import java.time.LocalDate;
import java.util.List;

public record MedicalHistoryAggregateResponse(
        Long patientId,
        String patientName,
        Integer age,
        String bloodGroup,
        List<HistoryPrescriptionResponse> pastPrescriptions
) {
    public record HistoryPrescriptionResponse(
            Long prescriptionId,
            LocalDate appointmentDate,
            String doctorName,
            String diagnosis,
            String notes,
            List<IssuedPrescriptionResponse.IssuedMedicineResponse> items
    ) {}
}
