package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

public record BookAppointmentRequest(
        @NotNull(message = "Doctor ID is required") Long doctorId,
        @NotNull(message = "Appointment date is required") LocalDate appointmentDate,
        @NotNull(message = "Start time is required") LocalTime startTime,
        String reason
) {}
