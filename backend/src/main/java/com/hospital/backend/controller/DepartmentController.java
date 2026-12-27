package com.hospital.backend.controller;

import com.hospital.backend.dto.response.DepartmentResponse;
import com.hospital.backend.service.DoctorService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DoctorService doctorService;

    public DepartmentController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @GetMapping
    public List<DepartmentResponse> getAllDepartments() {
        return doctorService.getAllDepartments();
    }
}
