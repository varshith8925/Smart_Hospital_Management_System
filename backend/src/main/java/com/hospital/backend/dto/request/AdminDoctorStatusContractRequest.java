package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record AdminDoctorStatusContractRequest(
        @NotNull Boolean active
) {}
