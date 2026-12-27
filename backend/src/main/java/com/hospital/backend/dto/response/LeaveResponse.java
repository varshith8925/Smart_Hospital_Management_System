package com.hospital.backend.dto.response;

import com.hospital.backend.enums.LeaveStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record LeaveResponse(
        Long id,
        Long doctorId,
        String doctorName,
        LocalDate startDate,
        LocalDate endDate,
        String reason,
        LeaveStatus status,
        String adminComment,
        long conflictingAppointments,
        LocalDateTime createdAt
) {}
