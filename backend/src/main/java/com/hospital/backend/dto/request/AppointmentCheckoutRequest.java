package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record AppointmentCheckoutRequest(
        @NotBlank(message = "Payment method is required")
        String paymentMethod
) {}
