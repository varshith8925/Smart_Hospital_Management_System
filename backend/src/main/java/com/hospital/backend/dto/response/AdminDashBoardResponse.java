package com.hospital.backend.dto.response;

public record AdminDashBoardResponse(
        long totalDoctors,
        long totalPatients,
        long totalAppointments,
        long pendingLeaves,
        Double totalRevenue
) {}
