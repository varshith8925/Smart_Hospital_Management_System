package com.hospital.backend.dto.response;

public record AdminPatientResponse(
        Long id,
        String name,
        String email,
        String phone,
        Integer age,
        String bloodGroup,
        boolean active
) {}
