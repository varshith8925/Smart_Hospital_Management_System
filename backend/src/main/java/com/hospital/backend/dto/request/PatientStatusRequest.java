package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record PatientStatusRequest(
        @NotNull(message = "Active status is required")
        Boolean active
) {}
