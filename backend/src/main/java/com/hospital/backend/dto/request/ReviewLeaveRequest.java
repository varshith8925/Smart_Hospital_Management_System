package com.hospital.backend.dto.request;

import jakarta.validation.constraints.NotNull;

public record ReviewLeaveRequest(
        @NotNull(message = "Approval decision is required") Boolean approve,
        String adminComment
) {}
