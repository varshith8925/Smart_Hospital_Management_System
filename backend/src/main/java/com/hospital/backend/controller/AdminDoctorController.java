package com.hospital.backend.controller;

import com.hospital.backend.dto.request.CreateDoctorRequest;
import com.hospital.backend.dto.response.DoctorResponse;
import com.hospital.backend.service.DoctorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/doctors")
public class AdminDoctorController {

    private final DoctorService doctorService;

    public AdminDoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @GetMapping
    public List<DoctorResponse> getAllDoctors() {
        return doctorService.getAllDoctorsForAdmin();
    }

    @PostMapping
    public ResponseEntity<DoctorResponse> createDoctor(@Valid @RequestBody CreateDoctorRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(doctorService.createDoctor(request));
    }

    @PatchMapping("/{id}/toggle-active")
    public DoctorResponse toggleActive(@PathVariable Long id) {
        return doctorService.toggleDoctorActive(id);
    }
}
