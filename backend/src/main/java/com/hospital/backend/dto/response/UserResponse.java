package com.hospital.backend.dto.response;

import com.hospital.backend.enums.Role;

public record UserResponse(
        Long id,
        String name,
        String email,
        Role role,
        String phone
) {}
