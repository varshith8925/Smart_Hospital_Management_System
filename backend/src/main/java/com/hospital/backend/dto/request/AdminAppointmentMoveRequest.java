package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

public record AdminAppointmentMoveRequest(
        @NotNull Long newDoctorId,
        @NotNull LocalDate newDate,
        @NotNull LocalTime newStartTime
) {}
