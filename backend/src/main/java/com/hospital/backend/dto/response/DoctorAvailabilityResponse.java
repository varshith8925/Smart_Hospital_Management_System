package com.hospital.backend.dto.response;

import java.time.LocalDate;
import java.util.List;

public record DoctorAvailabilityResponse(
        Long doctorId,
        LocalDate date,
        boolean onLeave,
        List<SlotResponse> slots
) {}
