package com.hospital.backend.service;

import com.hospital.backend.dto.request.WorkingHoursRequest;
import com.hospital.backend.dto.response.SlotResponse;
import com.hospital.backend.dto.response.WorkingHoursResponse;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.WorkingHours;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.LeaveStatus;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.LeaveRequestRepository;
import com.hospital.backend.repository.WorkingHoursRepository;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import com.hospital.backend.exception.BadRequestException;

@Service
public class SlotService {

    private final DoctorProfileRepository doctorProfileRepository;
    private final WorkingHoursRepository workingHoursRepository;
    private final AppointmentRequestRepository appointmentRequestRepository;
    private final LeaveRequestRepository leaveRequestRepository;

    @Autowired
    public SlotService(
            DoctorProfileRepository doctorProfileRepository,
            WorkingHoursRepository workingHoursRepository,
            AppointmentRequestRepository appointmentRequestRepository,
            LeaveRequestRepository leaveRequestRepository
    ) {
        this.doctorProfileRepository = doctorProfileRepository;
        this.workingHoursRepository = workingHoursRepository;
        this.appointmentRequestRepository = appointmentRequestRepository;
        this.leaveRequestRepository = leaveRequestRepository;
    }

    public SlotService(
            DoctorProfileRepository doctorProfileRepository,
            WorkingHoursRepository workingHoursRepository,
            AppointmentRequestRepository appointmentRequestRepository
    ) {
        this(doctorProfileRepository, workingHoursRepository, appointmentRequestRepository, null);
    }

    public List<WorkingHoursResponse> getWorkingHours(Long doctorId) {
        DoctorProfile doctor = getDoctor(doctorId);
        return workingHoursRepository.findByDoctorId(doctor.getId()).stream()
                .sorted(Comparator.comparing(WorkingHours::getDayOfWeek)
                        .thenComparing(WorkingHours::getStartTime))
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public WorkingHoursResponse addWorkingHours(Long doctorId, WorkingHoursRequest request) {
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException("End time must be after start time.");
        }

        DoctorProfile doctor = getDoctor(doctorId);
        WorkingHours saved = workingHoursRepository.save(WorkingHours.builder()
                .doctor(doctor)
                .dayOfWeek(request.dayOfWeek())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .active(request.active())
                .build());

        return toResponse(saved);
    }

    public void verifyDoctorOwnership(Long doctorId, String email) {
        DoctorProfile doctor = getDoctor(doctorId);
        if (!doctor.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new BadRequestException("You can only modify your own working hours.");
        }
    }

    @Transactional
    public void deleteWorkingHours(Long doctorId, Long workingHoursId) {
        WorkingHours wh = workingHoursRepository.findById(workingHoursId)
                .orElseThrow(() -> new ResourceNotFoundException("Working hours not found with id: " + workingHoursId));
        if (!wh.getDoctor().getId().equals(doctorId)) {
            throw new IllegalArgumentException("Working hours record does not belong to this doctor.");
        }
        workingHoursRepository.delete(wh);
    }

    public boolean isDoctorOnApprovedLeave(Long doctorId, LocalDate date) {
        if (leaveRequestRepository == null) {
            return false;
        }
        return leaveRequestRepository.existsApprovedLeaveForDate(
                doctorId,
                date,
                LeaveStatus.APPROVED
        );
    }

    public List<SlotResponse> getAvailableSlots(Long doctorId, LocalDate date) {
        DoctorProfile doctor = getDoctor(doctorId);
        if (isDoctorOnApprovedLeave(doctorId, date)) {
            return List.of();
        }
        DayOfWeek day = date.getDayOfWeek();

        List<WorkingHours> shifts = new ArrayList<>(workingHoursRepository
                .findByDoctorIdAndDayOfWeekAndActiveTrue(doctor.getId(), day));

        if (shifts.isEmpty()) {
            return List.of();
        }

        int durationMins = doctor.getSlotDurationMins();
        Set<LocalTime> bookedTimes = appointmentRequestRepository
                .findByDoctorIdAndAppointmentDateAndStatusNot(
                        doctor.getId(), date, AppointmentStatus.CANCELLED
                ).stream()
                .map(a -> a.getStartTime())
                .collect(Collectors.toSet());

        boolean isToday = date.equals(LocalDate.now());
        LocalTime now = LocalTime.now();

        List<SlotResponse> slots = new ArrayList<>();
        shifts.sort(Comparator.comparing(WorkingHours::getStartTime));

        for (WorkingHours shift : shifts) {
            LocalTime cursor = shift.getStartTime();
            while (!cursor.plusMinutes(durationMins).isAfter(shift.getEndTime())) {
                LocalTime slotEnd = cursor.plusMinutes(durationMins);
                boolean isPast = isToday && !cursor.isAfter(now);
                boolean isBooked = bookedTimes.contains(cursor);
                slots.add(new SlotResponse(cursor, slotEnd, !isPast && !isBooked));
                cursor = slotEnd;
            }
        }

        return slots;
    }

    private DoctorProfile getDoctor(Long doctorId) {
        return doctorProfileRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));
    }

    private WorkingHoursResponse toResponse(WorkingHours wh) {
        return new WorkingHoursResponse(
                wh.getId(),
                wh.getDoctor().getId(),
                wh.getDayOfWeek(),
                wh.getStartTime(),
                wh.getEndTime(),
                wh.isActive()
        );
    }
}
