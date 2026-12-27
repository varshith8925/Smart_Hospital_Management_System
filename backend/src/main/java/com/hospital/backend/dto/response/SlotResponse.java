package com.hospital.backend.dto.response;

import java.time.LocalTime;

public record SlotResponse(
        LocalTime startTime,
        LocalTime endTime,
        boolean available
) {}
