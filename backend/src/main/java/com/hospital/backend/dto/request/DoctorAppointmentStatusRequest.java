package com.hospital.backend.dto.request;

import com.hospital.backend.enums.AppointmentStatus;
import jakarta.validation.constraints.NotNull;

public record DoctorAppointmentStatusRequest(
        @NotNull(message = "Appointment status is required")
        AppointmentStatus status
) {}
