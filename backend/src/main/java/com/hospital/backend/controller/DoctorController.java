package com.hospital.backend.controller;

import com.hospital.backend.dto.response.DoctorResponse;
import com.hospital.backend.service.DoctorService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @GetMapping
    public List<DoctorResponse> getActiveDoctors(@RequestParam(required = false) Long departmentId) {
        return doctorService.getActiveDoctors(departmentId);
    }

    @GetMapping("/{id}")
    public DoctorResponse getDoctorById(@PathVariable Long id) {
        return doctorService.getDoctorById(id);
    }
}
