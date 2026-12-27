package com.hospital.backend.service;

import com.hospital.backend.dto.request.LeaveRequestDto;
import com.hospital.backend.dto.request.ReviewLeaveRequest;
import com.hospital.backend.dto.response.LeaveResponse;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.LeaveRequest;
import com.hospital.backend.entity.User;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.LeaveStatus;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.LeaveRequestRepository;
import com.hospital.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final UserRepository userRepository;
    private final AppointmentRequestRepository appointmentRequestRepository;

    public LeaveService(
            LeaveRequestRepository leaveRequestRepository,
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository,
            AppointmentRequestRepository appointmentRequestRepository
    ) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.userRepository = userRepository;
        this.appointmentRequestRepository = appointmentRequestRepository;
    }

    @Transactional
    public LeaveResponse applyLeave(String doctorEmail, LeaveRequestDto request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("End date cannot be before start date.");
        }

        User user = userRepository.findByEmail(doctorEmail.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor user not found."));
        DoctorProfile doctor = doctorProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));

        LeaveRequest leave = leaveRequestRepository.save(LeaveRequest.builder()
                .doctor(doctor)
                .startDate(request.startDate())
                .endDate(request.endDate())
                .reason(request.reason())
                .status(LeaveStatus.PENDING)
                .build());

        return toResponse(leave);
    }

    public List<LeaveResponse> getMyLeaves(String doctorEmail) {
        User user = userRepository.findByEmail(doctorEmail.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor user not found."));
        DoctorProfile doctor = doctorProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));

        return leaveRequestRepository.findByDoctorIdOrderByCreatedAtDesc(doctor.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<LeaveResponse> getAllLeavesForAdmin() {
        return leaveRequestRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public LeaveResponse reviewLeave(Long leaveId, ReviewLeaveRequest request) {
        LeaveRequest leave = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + leaveId));

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new ConflictException("Leave request has already been reviewed.");
        }

        leave.setStatus(request.approve() ? LeaveStatus.APPROVED : LeaveStatus.REJECTED);
        leave.setAdminComment(request.adminComment());

        LeaveRequest savedLeave = leaveRequestRepository.save(leave);

        if (request.approve()) {
            List<Appointment> conflictingAppointments =
                    appointmentRequestRepository.findConflictingAppointments(
                            leave.getDoctor().getId(),
                            leave.getStartDate(),
                            leave.getEndDate()
                    );
            for (Appointment appointment : conflictingAppointments) {
                appointment.setStatus(AppointmentStatus.CANCELLED);
            }
            if (!conflictingAppointments.isEmpty()) {
                appointmentRequestRepository.saveAll(conflictingAppointments);
            }
        }

        return toResponse(savedLeave);
    }

    private LeaveResponse toResponse(LeaveRequest leave) {
        long conflicts = appointmentRequestRepository.countConflictingAppointments(
                leave.getDoctor().getId(),
                leave.getStartDate(),
                leave.getEndDate()
        );

        return new LeaveResponse(
                leave.getId(),
                leave.getDoctor().getId(),
                leave.getDoctor().getUser().getName(),
                leave.getStartDate(),
                leave.getEndDate(),
                leave.getReason(),
                leave.getStatus(),
                leave.getAdminComment(),
                conflicts,
                leave.getCreatedAt()
        );
    }
}
