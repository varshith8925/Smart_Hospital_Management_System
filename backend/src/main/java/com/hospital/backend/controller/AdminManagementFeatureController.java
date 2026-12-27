package com.hospital.backend.controller;

import com.hospital.backend.dto.request.DepartmentWriteRequest;
import com.hospital.backend.dto.request.PatientStatusRequest;
import com.hospital.backend.dto.response.AdminPatientResponse;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.dto.response.DepartmentResponse;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.service.AdminManagementFeatureService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminManagementFeatureController {
    private final AdminManagementFeatureService service;

    public AdminManagementFeatureController(AdminManagementFeatureService service) {
        this.service = service;
    }

    @GetMapping("/departments")
    public List<DepartmentResponse> getDepartments() {
        return service.getDepartments();
    }

    @PostMapping("/departments")
    @ResponseStatus(HttpStatus.CREATED)
    public DepartmentResponse createDepartment(@Valid @RequestBody DepartmentWriteRequest request) {
        return service.createDepartment(request);
    }

    @PutMapping("/departments/{departmentId}")
    public DepartmentResponse updateDepartment(
            @PathVariable Long departmentId,
            @Valid @RequestBody DepartmentWriteRequest request
    ) {
        return service.updateDepartment(departmentId, request);
    }

    @DeleteMapping("/departments/{departmentId}")
    public ResponseEntity<Void> deleteDepartment(@PathVariable Long departmentId) {
        service.deleteDepartment(departmentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/appointments")
    public List<AppointmentResponse> getAppointments(
            @RequestParam(required = false) AppointmentStatus status,
            @RequestParam(required = false) LocalDate date
    ) {
        return service.getAppointments(status, date);
    }

    @GetMapping("/patients")
    public List<AdminPatientResponse> getPatients() {
        return service.getPatients();
    }

    @PatchMapping("/patients/{patientId}/status")
    public AdminPatientResponse setPatientStatus(
            @PathVariable Long patientId,
            @Valid @RequestBody PatientStatusRequest request
    ) {
        return service.setPatientStatus(patientId, request);
    }
}
