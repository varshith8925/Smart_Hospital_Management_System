package com.hospital.backend.dto.response;

import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.PaymentStatus;

public record AppointmentCheckoutResponse(
        Long appointmentId,
        AppointmentStatus status,
        PaymentStatus paymentStatus,
        String transactionRef,
        Double amountPaid
) {}
