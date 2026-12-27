package com.hospital.backend.dto.response;

import com.hospital.backend.enums.Role;

public record ProfileResponse(
        Long id,
        String name,
        String email,
        Role role,
        String phone,
        Integer age,
        String bloodGroup,
        boolean active
) {}
