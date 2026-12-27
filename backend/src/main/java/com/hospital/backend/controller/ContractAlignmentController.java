package com.hospital.backend.controller;

import com.hospital.backend.dto.request.*;
import com.hospital.backend.dto.response.*;
import com.hospital.backend.enums.LeaveStatus;
import com.hospital.backend.service.ContractAlignmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
public class ContractAlignmentController {
    private final ContractAlignmentService service;

    public ContractAlignmentController(ContractAlignmentService service) {
        this.service = service;
    }

    @GetMapping("/api/doctor/working-hours")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<WorkingHoursResponse> getWorkingHours(@AuthenticationPrincipal UserDetails user) {
        return service.getWorkingHours(user.getUsername());
    }

    @PutMapping("/api/doctor/working-hours")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<WorkingHoursResponse> replaceWorkingHours(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody List<WorkingHoursRequest> schedule
    ) {
        return service.replaceWorkingHours(user.getUsername(), schedule);
    }

    @GetMapping("/api/doctor/appointments")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<AppointmentResponse> getDoctorAppointments(
            @AuthenticationPrincipal UserDetails user,
            @RequestParam(required = false) LocalDate date
    ) {
        return service.getDoctorAppointments(user.getUsername(), date);
    }

    @PostMapping("/api/doctor/leaves")
    @PreAuthorize("hasRole('DOCTOR')")
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveResponse submitLeave(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody LeaveRequestDto request
    ) {
        return service.submitLeave(user.getUsername(), request);
    }

    @GetMapping("/api/doctor/leaves")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<LeaveResponse> getDoctorLeaves(@AuthenticationPrincipal UserDetails user) {
        return service.getDoctorLeaves(user.getUsername());
    }

    @GetMapping("/api/admin/leaves")
    @PreAuthorize("hasRole('ADMIN')")
    public List<AdminLeaveContractResponse> getAdminLeaves(
            @RequestParam(required = false) LeaveStatus status
    ) {
        return service.getAdminLeaves(status);
    }

    @PutMapping("/api/admin/leaves/{leaveId}/decision")
    @PreAuthorize("hasRole('ADMIN')")
    public AdminLeaveContractResponse decideLeave(
            @PathVariable Long leaveId,
            @Valid @RequestBody AdminLeaveDecisionContractRequest request
    ) {
        return service.decideLeave(leaveId, request);
    }

    @PutMapping("/api/admin/doctors/{doctorId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public DoctorResponse setDoctorStatus(
            @PathVariable Long doctorId,
            @Valid @RequestBody AdminDoctorStatusContractRequest request
    ) {
        return service.setDoctorStatus(doctorId, request);
    }

    @PutMapping("/api/admin/appointments/{appointmentId}/reschedule")
    @PreAuthorize("hasRole('ADMIN')")
    public AppointmentResponse rescheduleAdmin(
            @PathVariable Long appointmentId,
            @Valid @RequestBody AdminAppointmentMoveRequest request
    ) {
        return service.rescheduleAdmin(appointmentId, request);
    }

    @GetMapping("/api/admin/dashboard/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public DashboardContractResponse dashboard() {
        return service.dashboard();
    }
}
