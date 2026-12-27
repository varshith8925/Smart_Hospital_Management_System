package com.hospital.backend.dto.request;

import com.hospital.backend.enums.LeaveStatus;
import jakarta.validation.constraints.NotNull;

public record AdminLeaveDecisionContractRequest(
        @NotNull LeaveStatus status,
        String adminComment
) {}
