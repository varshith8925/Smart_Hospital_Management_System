package com.hospital.backend.service;

import com.hospital.backend.dto.request.CreateDoctorRequest;
import com.hospital.backend.dto.response.DepartmentResponse;
import com.hospital.backend.dto.response.DoctorResponse;
import com.hospital.backend.entity.Department;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.User;
import com.hospital.backend.enums.Role;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.DepartmentRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DoctorService {

    private final DepartmentRepository departmentRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DoctorService(
            DepartmentRepository departmentRepository,
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.departmentRepository = departmentRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAll().stream()
                .map(d -> new DepartmentResponse(d.getId(), d.getName(), d.getDescription()))
                .toList();
    }

    public List<DoctorResponse> getActiveDoctors(Long departmentId) {
        List<DoctorProfile> doctors = (departmentId != null)
                ? doctorProfileRepository.findByDepartmentIdAndUserActiveTrue(departmentId)
                : doctorProfileRepository.findByUserActiveTrue();
        return doctors.stream().map(this::toResponse).toList();
    }

    public DoctorResponse getDoctorById(Long id) {
        DoctorProfile doctor = doctorProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
        return toResponse(doctor);
    }

    public List<DoctorResponse> getAllDoctorsForAdmin() {
        return doctorProfileRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public DoctorResponse createDoctor(CreateDoctorRequest request) {
        if (userRepository.existsByEmail(request.email().toLowerCase())) {
            throw new ConflictException("Email already registered.");
        }

        Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + request.departmentId()));

        User user = userRepository.save(User.builder()
                .name(request.name())
                .email(request.email().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(Role.DOCTOR)
                .phone(request.phone())
                .active(true)
                .build());

        DoctorProfile profile = doctorProfileRepository.save(DoctorProfile.builder()
                .user(user)
                .department(department)
                .specialization(request.specialization())
                .consultationFee(request.consultationFee())
                .slotDurationMins(request.slotDurationMins())
                .monthlyLeaveLimit(request.monthlyLeaveLimit())
                .build());

        return toResponse(profile);
    }

    @Transactional
    public DoctorResponse toggleDoctorActive(Long id) {
        DoctorProfile doctor = doctorProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
        User user = doctor.getUser();
        user.setActive(!user.isActive());
        userRepository.save(user);
        return toResponse(doctor);
    }

    private DoctorResponse toResponse(DoctorProfile d) {
        return new DoctorResponse(
                d.getId(),
                d.getUser().getName(),
                d.getUser().getEmail(),
                d.getUser().getPhone(),
                d.getDepartment().getId(),
                d.getDepartment().getName(),
                d.getSpecialization(),
                d.getConsultationFee(),
                d.getSlotDurationMins(),
                d.getMonthlyLeaveLimit(),
                d.getUser().isActive()
        );
    }
}
