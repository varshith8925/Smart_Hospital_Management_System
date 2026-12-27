package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank(message = "Name is required")
        String name,
        @Size(max = 20, message = "Phone number is too long")
        String phone,
        Integer age,
        String bloodGroup
) {}
