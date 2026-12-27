package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record DepartmentWriteRequest(
        @NotBlank(message = "Department name is required")
        String name,
        String description
) {}
