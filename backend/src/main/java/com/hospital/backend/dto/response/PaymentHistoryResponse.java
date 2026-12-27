package com.hospital.backend.dto.response;

import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.PaymentStatus;

import java.time.LocalDate;
import java.time.LocalTime;

public record PaymentHistoryResponse(
        Long appointmentId,
        LocalDate appointmentDate,
        LocalTime startTime,
        String doctorName,
        String departmentName,
        AppointmentStatus appointmentStatus,
        PaymentStatus paymentStatus,
        String transactionRef,
        Double amount
) {}
