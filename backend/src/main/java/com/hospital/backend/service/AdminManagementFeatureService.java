package com.hospital.backend.service;

import com.hospital.backend.dto.request.DepartmentWriteRequest;
import com.hospital.backend.dto.request.PatientStatusRequest;
import com.hospital.backend.dto.response.AdminPatientResponse;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.dto.response.DepartmentResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.Department;
import com.hospital.backend.entity.User;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.Role;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DepartmentRepository;
import com.hospital.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class AdminManagementFeatureService {
    private final DepartmentRepository departmentRepository;
    private final AppointmentRequestRepository appointmentRepository;
    private final UserRepository userRepository;

    public AdminManagementFeatureService(
            DepartmentRepository departmentRepository,
            AppointmentRequestRepository appointmentRepository,
            UserRepository userRepository
    ) {
        this.departmentRepository = departmentRepository;
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
    }

    public List<DepartmentResponse> getDepartments() {
        return departmentRepository.findAll().stream()
                .map(department -> new DepartmentResponse(
                        department.getId(), department.getName(), department.getDescription()))
                .toList();
    }

    @Transactional
    public DepartmentResponse createDepartment(DepartmentWriteRequest request) {
        if (departmentRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("A department with this name already exists.");
        }
        Department department = departmentRepository.save(Department.builder()
                .name(request.name().trim())
                .description(request.description())
                .build());
        return new DepartmentResponse(department.getId(), department.getName(), department.getDescription());
    }

    @Transactional
    public DepartmentResponse updateDepartment(Long departmentId, DepartmentWriteRequest request) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));
        departmentRepository.findByNameIgnoreCase(request.name().trim())
                .filter(existing -> !existing.getId().equals(departmentId))
                .ifPresent(existing -> {
                    throw new ConflictException("A department with this name already exists.");
                });
        department.setName(request.name().trim());
        department.setDescription(request.description());
        department = departmentRepository.save(department);
        return new DepartmentResponse(department.getId(), department.getName(), department.getDescription());
    }

    @Transactional
    public void deleteDepartment(Long departmentId) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));
        departmentRepository.delete(department);
    }

    public List<AppointmentResponse> getAppointments(
            AppointmentStatus status,
            LocalDate date
    ) {
        return appointmentRepository.findAll().stream()
                .filter(appointment -> status == null || appointment.getStatus() == status)
                .filter(appointment -> date == null || appointment.getAppointmentDate().equals(date))
                .sorted((left, right) -> {
                    int dateCompare = right.getAppointmentDate().compareTo(left.getAppointmentDate());
                    return dateCompare != 0
                            ? dateCompare
                            : right.getStartTime().compareTo(left.getStartTime());
                })
                .map(this::appointmentResponse)
                .toList();
    }

    public List<AdminPatientResponse> getPatients() {
        return userRepository.findAll().stream()
                .filter(user -> user.getRole() == Role.PATIENT)
                .map(user -> new AdminPatientResponse(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getPhone(),
                        user.getAge(),
                        user.getBloodGroup(),
                        user.isActive()
                ))
                .toList();
    }

    @Transactional
    public AdminPatientResponse setPatientStatus(Long patientId, PatientStatusRequest request) {
        User patient = userRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id: " + patientId));
        if (patient.getRole() != Role.PATIENT) {
            throw new IllegalArgumentException("The requested user is not a patient.");
        }
        patient.setActive(request.active());
        patient = userRepository.save(patient);
        return new AdminPatientResponse(
                patient.getId(), patient.getName(), patient.getEmail(), patient.getPhone(),
                patient.getAge(), patient.getBloodGroup(), patient.isActive());
    }

    private AppointmentResponse appointmentResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getPatient().getId(),
                appointment.getPatient().getName(),
                appointment.getDoctor().getId(),
                appointment.getDoctor().getUser().getName(),
                appointment.getDoctor().getDepartment().getName(),
                appointment.getAppointmentDate(),
                appointment.getStartTime(),
                appointment.getEndTime(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getAmount(),
                appointment.getReason()
        );
    }
}
