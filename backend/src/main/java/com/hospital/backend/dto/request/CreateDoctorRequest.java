package com.hospital.backend.dto.request;

import jakarta.validation.constraints.*;

public record CreateDoctorRequest(
        @NotBlank(message = "Name is required")
        String name,

        @NotBlank(message = "Email is required") @Email(message = "Valid email required")
        String email,

        @NotBlank(message = "Password is required") @Size(min = 8, message = "Min 8 characters") String password,
        String phone,

        @NotNull(message = "Department ID is required")
        Long departmentId,

        @NotBlank(message = "Specialization is required")
        String specialization,

        @NotNull @Positive(message = "Fee must be positive")
        Double consultationFee,

        @NotNull @Min(10) @Max(120)
        Integer slotDurationMins,

        @NotNull @Min(0) @Max(31)
        Integer monthlyLeaveLimit
) {}
