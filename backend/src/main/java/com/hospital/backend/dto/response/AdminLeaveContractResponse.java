package com.hospital.backend.dto.response;

import com.hospital.backend.enums.LeaveStatus;

import java.time.LocalDate;

public record AdminLeaveContractResponse(
        Long id,
        Long doctorId,
        String doctorName,
        String departmentName,
        LocalDate startDate,
        LocalDate endDate,
        String reason,
        LeaveStatus status,
        String adminComment,
        long monthlyLeavesUsed,
        int monthlyLeaveLimit,
        long conflictingAppointmentCount
) {}
