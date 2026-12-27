package com.hospital.backend.service;

import com.hospital.backend.dto.request.BookAppointmentRequest;
import com.hospital.backend.dto.request.RescheduleAppointmentRequest;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.User;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.PaymentStatus;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.LeaveRequestRepository;
import com.hospital.backend.repository.UserRepository;
import com.hospital.backend.repository.WorkingHoursRepository;
import com.hospital.backend.entity.WorkingHours;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRequestRepository appointmentRequestRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final UserRepository userRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final WorkingHoursRepository workingHoursRepository;

    @Autowired
    public AppointmentService(
            AppointmentRequestRepository appointmentRequestRepository,
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository,
            LeaveRequestRepository leaveRequestRepository,
            WorkingHoursRepository workingHoursRepository
    ) {
        this.appointmentRequestRepository = appointmentRequestRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.userRepository = userRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.workingHoursRepository = workingHoursRepository;
    }

    public AppointmentService(
            AppointmentRequestRepository appointmentRequestRepository,
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository,
            LeaveRequestRepository leaveRequestRepository
    ) {
        this(appointmentRequestRepository, doctorProfileRepository, userRepository, leaveRequestRepository, null);
    }

    public AppointmentService(
            AppointmentRequestRepository appointmentRequestRepository,
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository
    ) {
        this(appointmentRequestRepository, doctorProfileRepository, userRepository, null, null);
    }

    @Transactional
    public AppointmentResponse bookAppointment(String patientEmail, BookAppointmentRequest request) {
        return bookAppointment(patientEmail, request, null);
    }

    @Transactional
    public AppointmentResponse bookAppointment(
            String patientEmail,
            BookAppointmentRequest request,
            String idempotencyKey
    ) {
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            java.util.Optional<Appointment> previous =
                    appointmentRequestRepository.findByIdempotencyKey(idempotencyKey.trim());
            if (previous.isPresent()) {
                Appointment existing = previous.get();
                if (!existing.getPatient().getEmail().equalsIgnoreCase(patientEmail)
                        || !existing.getDoctor().getId().equals(request.doctorId())
                        || !existing.getAppointmentDate().equals(request.appointmentDate())
                        || !existing.getStartTime().equals(request.startTime())) {
                    throw new ConflictException("The idempotency key was already used for a different request.");
                }
                return toResponse(existing);
            }
        }
        User patient = userRepository.findByEmail(patientEmail.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found."));

        DoctorProfile doctor = doctorProfileRepository.findLockedById(request.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + request.doctorId()));

        if (!doctor.getUser().isActive()) {
            throw new IllegalArgumentException("This doctor is currently unavailable for booking.");
        }

        validateFutureSlot(request.appointmentDate(), request.startTime());
        validateApprovedLeave(doctor.getId(), request.appointmentDate());
        validateWorkingHours(doctor, request.appointmentDate(), request.startTime());

        boolean alreadyBooked = appointmentRequestRepository
                .existsByDoctorIdAndAppointmentDateAndStartTimeAndStatusNot(
                        doctor.getId(),
                        request.appointmentDate(),
                        request.startTime(),
                        AppointmentStatus.CANCELLED
                );
        if (alreadyBooked) {
            throw new ConflictException("This slot is already booked. Please choose another time.");
        }

        LocalTime endTime = request.startTime().plusMinutes(doctor.getSlotDurationMins());

        Appointment appointment = appointmentRequestRepository.save(Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentDate(request.appointmentDate())
                .startTime(request.startTime())
                .endTime(endTime)
                .status(AppointmentStatus.PENDING_PAYMENT)
                .paymentStatus(PaymentStatus.UNPAID)
                .amount(doctor.getConsultationFee())
                .reason(request.reason())
                .idempotencyKey(idempotencyKey == null || idempotencyKey.isBlank()
                        ? null : idempotencyKey.trim())
                .build());

        return toResponse(appointment);
    }

    public List<AppointmentResponse> getMyPatientAppointments(String patientEmail, AppointmentStatus status) {
        User patient = userRepository.findByEmail(patientEmail.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found."));

        List<Appointment> appointments = (status != null)
                ? appointmentRequestRepository.findByPatientIdAndStatusOrderByAppointmentDateDescStartTimeDesc(patient.getId(), status)
                : appointmentRequestRepository.findByPatientIdOrderByAppointmentDateDescStartTimeDesc(patient.getId());

        return appointments.stream().map(this::toResponse).toList();
    }

    public List<AppointmentResponse> getMyDoctorAppointments(String doctorEmail) {
        User user = userRepository.findByEmail(doctorEmail.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor user not found."));

        DoctorProfile doctor = doctorProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));

        return appointmentRequestRepository
                .findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(doctor.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse cancelAppointment(Long appointmentId, String patientEmail) {
        Appointment appointment = getOwnedAppointment(appointmentId, patientEmail);

        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new IllegalArgumentException("Appointment is already cancelled.");
        }
        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new IllegalArgumentException("Completed appointments cannot be cancelled.");
        }

        appointment.setStatus(AppointmentStatus.CANCELLED);
        return toResponse(appointmentRequestRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponse rescheduleAppointment(
            Long appointmentId,
            String patientEmail,
            RescheduleAppointmentRequest request
    ) {
        Appointment appointment = getOwnedAppointment(appointmentId, patientEmail);

        if (appointment.getStatus() == AppointmentStatus.CANCELLED
                || appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new IllegalArgumentException("Cannot reschedule a cancelled or completed appointment.");
        }

        validateFutureSlot(request.newDate(), request.newStartTime());
        validateApprovedLeave(appointment.getDoctor().getId(), request.newDate());
        validateWorkingHours(appointment.getDoctor(), request.newDate(), request.newStartTime());

        boolean slotTaken = appointmentRequestRepository
                .existsByDoctorIdAndAppointmentDateAndStartTimeAndStatusNot(
                        appointment.getDoctor().getId(),
                        request.newDate(),
                        request.newStartTime(),
                        AppointmentStatus.CANCELLED
                );
        if (slotTaken) {
            throw new ConflictException("The selected new slot is already booked.");
        }

        int durationMins = appointment.getDoctor().getSlotDurationMins();
        appointment.setAppointmentDate(request.newDate());
        appointment.setStartTime(request.newStartTime());
        appointment.setEndTime(request.newStartTime().plusMinutes(durationMins));
        appointment.setStatus(AppointmentStatus.RESCHEDULED);

        return toResponse(appointmentRequestRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponse completeAppointment(Long appointmentId, String doctorEmail) {
        Appointment appointment = appointmentRequestRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));

        if (!appointment.getDoctor().getUser().getEmail().equalsIgnoreCase(doctorEmail)) {
            throw new IllegalArgumentException("You can only complete your own appointments.");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new IllegalArgumentException("Cannot complete a cancelled appointment.");
        }

        appointment.setStatus(AppointmentStatus.COMPLETED);
        return toResponse(appointmentRequestRepository.save(appointment));
    }

    private Appointment getOwnedAppointment(Long appointmentId, String patientEmail) {
        Appointment appointment = appointmentRequestRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));

        if (!appointment.getPatient().getEmail().equalsIgnoreCase(patientEmail)) {
            throw new IllegalArgumentException("You can only modify your own appointments.");
        }
        return appointment;
    }

    private void validateFutureSlot(LocalDate date, LocalTime time) {
        if (date.isBefore(LocalDate.now())
                || (date.equals(LocalDate.now()) && !time.isAfter(LocalTime.now()))) {
            throw new IllegalArgumentException("Appointment must be in the future.");
        }
    }

    private void validateApprovedLeave(Long doctorId, LocalDate date) {
        if (leaveRequestRepository == null) {
            return;
        }
        if (leaveRequestRepository.existsApprovedLeaveForDate(
                doctorId,
                date,
                com.hospital.backend.enums.LeaveStatus.APPROVED
        )) {
            throw new ConflictException("This doctor is on approved leave on the selected date.");
        }
    }

    private void validateWorkingHours(DoctorProfile doctor, LocalDate date, LocalTime startTime) {
        if (workingHoursRepository == null) {
            return;
        }
        java.time.DayOfWeek day = date.getDayOfWeek();
        boolean withinHours = workingHoursRepository
                .findByDoctorIdAndDayOfWeekAndActiveTrue(doctor.getId(), day)
                .stream()
                .anyMatch(hours -> !startTime.isBefore(hours.getStartTime())
                        && !startTime.plusMinutes(doctor.getSlotDurationMins()).isAfter(hours.getEndTime()));
        if (!withinHours) {
            throw new ConflictException("The selected time is outside the doctor's working hours.");
        }
    }

    private AppointmentResponse toResponse(Appointment a) {
        return new AppointmentResponse(
                a.getId(),
                a.getPatient().getId(),
                a.getPatient().getName(),
                a.getDoctor().getId(),
                a.getDoctor().getUser().getName(),
                a.getDoctor().getDepartment().getName(),
                a.getAppointmentDate(),
                a.getStartTime(),
                a.getEndTime(),
                a.getStatus(),
                a.getPaymentStatus(),
                a.getAmount(),
                a.getReason()
        );
    }
}
