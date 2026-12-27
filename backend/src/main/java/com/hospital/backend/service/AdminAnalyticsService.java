package com.hospital.backend.service;

import com.hospital.backend.dto.response.AdminDashBoardResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.enums.LeaveStatus;
import com.hospital.backend.enums.PaymentStatus;
import com.hospital.backend.enums.Role;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.LeaveRequestRepository;
import com.hospital.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminAnalyticsService {

    private final DoctorProfileRepository doctorProfileRepository;
    private final UserRepository userRepository;
    private final AppointmentRequestRepository appointmentRequestRepository;
    private final LeaveRequestRepository leaveRequestRepository;

    public AdminAnalyticsService(
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository,
            AppointmentRequestRepository appointmentRequestRepository,
            LeaveRequestRepository leaveRequestRepository
    ) {
        this.doctorProfileRepository = doctorProfileRepository;
        this.userRepository = userRepository;
        this.appointmentRequestRepository = appointmentRequestRepository;
        this.leaveRequestRepository = leaveRequestRepository;
    }

    public AdminDashBoardResponse getDashboardStats() {
        long totalDoctors = doctorProfileRepository.count();
        long totalPatients = userRepository.countByRole(Role.PATIENT);
        long totalAppointments = appointmentRequestRepository.count();
        long pendingLeaves = leaveRequestRepository.countByStatus(LeaveStatus.PENDING);
        Double totalRevenue = appointmentRequestRepository.sumRevenueByPaymentStatus(PaymentStatus.PAID);

        return new AdminDashBoardResponse(
                totalDoctors,
                totalPatients,
                totalAppointments,
                pendingLeaves,
                totalRevenue != null ? totalRevenue : 0.0
        );
    }

    @Transactional
    public void markAppointmentPaid(Long appointmentId) {
        Appointment appointment = appointmentRequestRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
        appointment.setPaymentStatus(PaymentStatus.PAID);
        appointmentRequestRepository.save(appointment);
    }
}
