package com.hospital.backend.service;

import com.hospital.backend.dto.request.ProfileUpdateRequest;
import com.hospital.backend.dto.response.PaymentHistoryResponse;
import com.hospital.backend.dto.response.ProfileResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.User;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
public class ProfileFeatureService {
    private final UserRepository userRepository;
    private final AppointmentRequestRepository appointmentRepository;

    public ProfileFeatureService(
            UserRepository userRepository,
            AppointmentRequestRepository appointmentRepository
    ) {
        this.userRepository = userRepository;
        this.appointmentRepository = appointmentRepository;
    }

    public ProfileResponse getProfile(String email) {
        return profileResponse(findUser(email));
    }

    @Transactional
    public ProfileResponse updateProfile(String email, ProfileUpdateRequest request) {
        User user = findUser(email);
        user.setName(request.name().trim());
        user.setPhone(request.phone());
        user.setAge(request.age());
        user.setBloodGroup(request.bloodGroup());
        return profileResponse(userRepository.save(user));
    }

    public List<PaymentHistoryResponse> getPaymentHistory(String email) {
        User patient = findUser(email);
        return appointmentRepository
                .findByPatientIdOrderByAppointmentDateDescStartTimeDesc(patient.getId())
                .stream()
                .map(this::paymentHistoryResponse)
                .sorted(Comparator
                        .comparing(PaymentHistoryResponse::appointmentDate)
                        .reversed()
                        .thenComparing(PaymentHistoryResponse::startTime, Comparator.reverseOrder()))
                .toList();
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private ProfileResponse profileResponse(User user) {
        return new ProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getPhone(),
                user.getAge(),
                user.getBloodGroup(),
                user.isActive()
        );
    }

    private PaymentHistoryResponse paymentHistoryResponse(Appointment appointment) {
        return new PaymentHistoryResponse(
                appointment.getId(),
                appointment.getAppointmentDate(),
                appointment.getStartTime(),
                appointment.getDoctor().getUser().getName(),
                appointment.getDoctor().getDepartment().getName(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getTransactionRef(),
                appointment.getAmount()
        );
    }
}
