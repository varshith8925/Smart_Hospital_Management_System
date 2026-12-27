package com.hospital.backend.dto.response;

public record DoctorResponse(
        Long id,
        String name,
        String email,
        String phone,
        Long departmentId,
        String departmentName,
        String specialization,
        Double consultationFee,
        Integer slotDurationMins,
        Integer monthlyLeaveLimit,
        boolean active
) {}
