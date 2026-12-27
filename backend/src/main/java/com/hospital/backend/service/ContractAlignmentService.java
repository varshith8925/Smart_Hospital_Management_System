package com.hospital.backend.service;

import com.hospital.backend.dto.request.*;
import com.hospital.backend.dto.response.*;
import com.hospital.backend.entity.*;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.LeaveStatus;
import com.hospital.backend.enums.PaymentStatus;
import com.hospital.backend.enums.Role;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ContractAlignmentService {
    private final WorkingHoursRepository workingHoursRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final UserRepository userRepository;
    private final LeaveRequestRepository leaveRepository;
    private final AppointmentRequestRepository appointmentRepository;

    public ContractAlignmentService(
            WorkingHoursRepository workingHoursRepository,
            DoctorProfileRepository doctorProfileRepository,
            UserRepository userRepository,
            LeaveRequestRepository leaveRepository,
            AppointmentRequestRepository appointmentRepository
    ) {
        this.workingHoursRepository = workingHoursRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.userRepository = userRepository;
        this.leaveRepository = leaveRepository;
        this.appointmentRepository = appointmentRepository;
    }

    private DoctorProfile getDoctor(String email) {
        User user = userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor user not found."));
        return doctorProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));
    }

    public List<WorkingHoursResponse> getWorkingHours(String email) {
        return workingHoursRepository.findByDoctorId(getDoctor(email).getId()).stream()
                .map(this::workingHoursResponse).toList();
    }

    @Transactional
    public List<WorkingHoursResponse> replaceWorkingHours(
            String email,
            List<WorkingHoursRequest> schedule
    ) {
        DoctorProfile doctor = getDoctor(email);
        for (WorkingHoursRequest item : schedule) {
            if (!item.endTime().isAfter(item.startTime())) {
                throw new IllegalArgumentException("End time must be after start time.");
            }
        }
        workingHoursRepository.deleteByDoctorId(doctor.getId());
        return schedule.stream()
                .map(item -> workingHoursRepository.save(WorkingHours.builder()
                        .doctor(doctor)
                        .dayOfWeek(item.dayOfWeek())
                        .startTime(item.startTime())
                        .endTime(item.endTime())
                        .active(item.active())
                        .build()))
                .map(this::workingHoursResponse)
                .toList();
    }

    public List<AppointmentResponse> getDoctorAppointments(String email, LocalDate date) {
        DoctorProfile doctor = getDoctor(email);
        List<Appointment> appointments = date == null
                ? appointmentRepository.findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(doctor.getId())
                : appointmentRepository.findByDoctorIdAndAppointmentDateOrderByStartTimeAsc(doctor.getId(), date);
        return appointments.stream().map(this::appointmentResponse).toList();
    }

    @Transactional
    public LeaveResponse submitLeave(String email, LeaveRequestDto request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new IllegalArgumentException("End date cannot be before start date.");
        }
        LeaveRequest leave = leaveRepository.save(LeaveRequest.builder()
                .doctor(getDoctor(email))
                .startDate(request.startDate())
                .endDate(request.endDate())
                .reason(request.reason())
                .status(LeaveStatus.PENDING)
                .build());
        return leaveResponse(leave);
    }

    public List<LeaveResponse> getDoctorLeaves(String email) {
        DoctorProfile doctor = getDoctor(email);
        return leaveRepository.findByDoctorIdOrderByCreatedAtDesc(doctor.getId())
                .stream().map(this::leaveResponse).toList();
    }

    public List<AdminLeaveContractResponse> getAdminLeaves(LeaveStatus status) {
        List<LeaveRequest> leaves = status == null
                ? leaveRepository.findAll()
                : leaveRepository.findByStatusOrderByCreatedAtAsc(status);
        return leaves.stream().map(this::adminLeaveResponse).toList();
    }

    @Transactional
    public AdminLeaveContractResponse decideLeave(
            Long leaveId,
            AdminLeaveDecisionContractRequest request
    ) {
        LeaveRequest leave = leaveRepository.findById(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + leaveId));
        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new ConflictException("Leave request has already been reviewed.");
        }
        if (request.status() == LeaveStatus.APPROVED) {
            YearMonth month = YearMonth.from(leave.getStartDate());
            long used = leaveRepository.findApprovedLeavesInRange(
                    leave.getDoctor().getId(),
                    month.atDay(1),
                    month.atEndOfMonth()
            ).size();
            if (used >= leave.getDoctor().getMonthlyLeaveLimit()) {
                throw new ConflictException("The doctor has exceeded the monthly leave limit.");
            }
        }
        leave.setStatus(request.status());
        leave.setAdminComment(request.adminComment());
        LeaveRequest savedLeave = leaveRepository.save(leave);

        if (request.status() == LeaveStatus.APPROVED) {
            List<Appointment> conflictingAppointments =
                    appointmentRepository.findConflictingAppointments(
                            leave.getDoctor().getId(),
                            leave.getStartDate(),
                            leave.getEndDate()
                    );
            for (Appointment appointment : conflictingAppointments) {
                appointment.setStatus(AppointmentStatus.CANCELLED);
            }
            if (!conflictingAppointments.isEmpty()) {
                appointmentRepository.saveAll(conflictingAppointments);
            }
        }

        return adminLeaveResponse(savedLeave);
    }

    @Transactional
    public DoctorResponse setDoctorStatus(
            Long doctorId,
            AdminDoctorStatusContractRequest request
    ) {
        DoctorProfile doctor = doctorProfileRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));
        doctor.getUser().setActive(request.active());
        userRepository.save(doctor.getUser());
        return doctorResponse(doctor);
    }

    @Transactional
    public AppointmentResponse rescheduleAdmin(
            Long appointmentId,
            AdminAppointmentMoveRequest request
    ) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
        DoctorProfile doctor = doctorProfileRepository.findLockedById(request.newDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + request.newDoctorId()));
        if (!doctor.getUser().isActive()) {
            throw new ConflictException("This doctor is currently unavailable.");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED
                || appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new IllegalArgumentException("Cannot reschedule a cancelled or completed appointment.");
        }
        if (request.newDate().isBefore(LocalDate.now())
                || (request.newDate().equals(LocalDate.now())
                && !request.newStartTime().isAfter(java.time.LocalTime.now()))) {
            throw new IllegalArgumentException("Appointment must be in the future.");
        }
        if (leaveRepository.existsApprovedLeaveForDate(
                doctor.getId(), request.newDate(), LeaveStatus.APPROVED)) {
            throw new ConflictException("This doctor is on approved leave on the selected date.");
        }
        boolean withinHours = workingHoursRepository
                .findByDoctorIdAndDayOfWeekAndActiveTrue(doctor.getId(), request.newDate().getDayOfWeek())
                .stream()
                .anyMatch(hours -> !request.newStartTime().isBefore(hours.getStartTime())
                        && !request.newStartTime().plusMinutes(doctor.getSlotDurationMins()).isAfter(hours.getEndTime()));
        if (!withinHours) {
            throw new ConflictException("The selected time is outside the doctor's working hours.");
        }
        boolean taken = appointmentRepository.existsByDoctorIdAndAppointmentDateAndStartTimeAndStatusNot(
                doctor.getId(), request.newDate(), request.newStartTime(), AppointmentStatus.CANCELLED);
        if (taken) {
            throw new ConflictException("The selected new slot is already booked.");
        }
        appointment.setDoctor(doctor);
        appointment.setAppointmentDate(request.newDate());
        appointment.setStartTime(request.newStartTime());
        appointment.setEndTime(request.newStartTime().plusMinutes(doctor.getSlotDurationMins()));
        appointment.setStatus(AppointmentStatus.RESCHEDULED);
        appointment.setAmount(doctor.getConsultationFee());
        return appointmentResponse(appointmentRepository.save(appointment));
    }

    public DashboardContractResponse dashboard() {
        List<Appointment> appointments = appointmentRepository.findAll();
        Map<String, Long> departmentVisits = appointments.stream()
                .collect(Collectors.groupingBy(a -> a.getDoctor().getDepartment().getName(), Collectors.counting()));
        Map<String, Long> doctorVisits = appointments.stream()
                .collect(Collectors.groupingBy(a -> a.getDoctor().getUser().getName(), Collectors.counting()));

        return new DashboardContractResponse(
                doctorProfileRepository.count(),
                userRepository.countByRole(Role.PATIENT),
                appointmentRepository.count(),
                leaveRepository.countByStatus(LeaveStatus.PENDING),
                appointmentRepository.sumRevenueByPaymentStatus(PaymentStatus.PAID),
                departmentVisits.entrySet().stream()
                        .map(entry -> new DashboardContractResponse.DepartmentVisitResponse(entry.getKey(), entry.getValue()))
                        .sorted((a, b) -> Long.compare(b.visitCount(), a.visitCount()))
                        .toList(),
                doctorVisits.entrySet().stream()
                        .map(entry -> new DashboardContractResponse.DoctorVisitResponse(entry.getKey(), entry.getValue()))
                        .sorted((a, b) -> Long.compare(b.visitCount(), a.visitCount()))
                        .toList()
        );
    }

    private WorkingHoursResponse workingHoursResponse(WorkingHours value) {
        return new WorkingHoursResponse(
                value.getId(), value.getDoctor().getId(), value.getDayOfWeek(),
                value.getStartTime(), value.getEndTime(), value.isActive());
    }

    private LeaveResponse leaveResponse(LeaveRequest leave) {
        long conflicts = appointmentRepository.countConflictingAppointments(
                leave.getDoctor().getId(), leave.getStartDate(), leave.getEndDate());
        return new LeaveResponse(
                leave.getId(), leave.getDoctor().getId(), leave.getDoctor().getUser().getName(),
                leave.getStartDate(), leave.getEndDate(), leave.getReason(), leave.getStatus(),
                leave.getAdminComment(), conflicts, leave.getCreatedAt());
    }

    private AdminLeaveContractResponse adminLeaveResponse(LeaveRequest leave) {
        YearMonth month = YearMonth.from(leave.getStartDate());
        long monthlyUsed = leaveRepository.findApprovedLeavesInRange(
                leave.getDoctor().getId(), month.atDay(1), month.atEndOfMonth()).size();
        long conflicts = appointmentRepository.countConflictingAppointments(
                leave.getDoctor().getId(), leave.getStartDate(), leave.getEndDate());
        return new AdminLeaveContractResponse(
                leave.getId(), leave.getDoctor().getId(), leave.getDoctor().getUser().getName(),
                leave.getDoctor().getDepartment().getName(), leave.getStartDate(),
                leave.getEndDate(), leave.getReason(), leave.getStatus(), leave.getAdminComment(),
                monthlyUsed, leave.getDoctor().getMonthlyLeaveLimit(), conflicts);
    }

    private AppointmentResponse appointmentResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(), appointment.getPatient().getId(), appointment.getPatient().getName(),
                appointment.getDoctor().getId(), appointment.getDoctor().getUser().getName(),
                appointment.getDoctor().getDepartment().getName(), appointment.getAppointmentDate(),
                appointment.getStartTime(), appointment.getEndTime(), appointment.getStatus(),
                appointment.getPaymentStatus(), appointment.getAmount(), appointment.getReason());
    }

    private DoctorResponse doctorResponse(DoctorProfile doctor) {
        return new DoctorResponse(
                doctor.getId(), doctor.getUser().getName(), doctor.getUser().getEmail(),
                doctor.getUser().getPhone(), doctor.getDepartment().getId(),
                doctor.getDepartment().getName(), doctor.getSpecialization(),
                doctor.getConsultationFee(), doctor.getSlotDurationMins(),
                doctor.getMonthlyLeaveLimit(), doctor.getUser().isActive());
    }
}
