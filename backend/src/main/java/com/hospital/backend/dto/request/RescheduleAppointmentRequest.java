package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

public record RescheduleAppointmentRequest(
        @NotNull(message = "New date is required") LocalDate newDate,
        @NotNull(message = "New start time is required") LocalTime newStartTime
) {}
