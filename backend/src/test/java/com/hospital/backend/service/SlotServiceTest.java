package com.hospital.backend.service;

import com.hospital.backend.dto.request.WorkingHoursRequest;
import com.hospital.backend.dto.response.SlotResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.User;
import com.hospital.backend.entity.WorkingHours;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.LeaveStatus;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.LeaveRequestRepository;
import com.hospital.backend.repository.WorkingHoursRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SlotServiceTest {

	@Mock
	private DoctorProfileRepository doctorProfileRepository;
	@Mock
	private WorkingHoursRepository workingHoursRepository;
	@Mock
	private AppointmentRequestRepository appointmentRequestRepository;
	@Mock
	private LeaveRequestRepository leaveRequestRepository;

	private SlotService slotService;
	private DoctorProfile doctor;

	@BeforeEach
	void setUp() {
		slotService = new SlotService(
				doctorProfileRepository,
				workingHoursRepository,
				appointmentRequestRepository,
				leaveRequestRepository
		);

		User doctorUser = User.builder()
				.id(2L)
				.name("Dr. Ananya")
				.email("ananya@hospital.com")
				.active(true)
				.build();
		doctor = DoctorProfile.builder()
				.id(5L)
				.user(doctorUser)
				.slotDurationMins(30)
				.build();
	}

	@Test
	void rejectsEndTimeBeforeStartTime() {
		WorkingHoursRequest request = new WorkingHoursRequest(
				java.time.DayOfWeek.MONDAY,
				LocalTime.of(11, 0),
				LocalTime.of(9, 0),
				true
		);

		assertThrows(IllegalArgumentException.class,
				() -> slotService.addWorkingHours(5L, request));
	}

	@Test
	void generatesSlotsAndMarksBookedTimeUnavailable() {
		LocalDate date = LocalDate.now().plusDays(7);
		while (date.getDayOfWeek() == java.time.DayOfWeek.SUNDAY) {
			date = date.plusDays(1);
		}

		WorkingHours shift = WorkingHours.builder()
				.id(10L)
				.doctor(doctor)
				.dayOfWeek(date.getDayOfWeek())
				.startTime(LocalTime.of(10, 0))
				.endTime(LocalTime.of(11, 0))
				.active(true)
				.build();

		Appointment booked = Appointment.builder()
				.startTime(LocalTime.of(10, 0))
				.status(AppointmentStatus.CONFIRMED)
				.build();

		when(doctorProfileRepository.findById(5L)).thenReturn(Optional.of(doctor));
		when(leaveRequestRepository.existsApprovedLeaveForDate(
				eq(5L), eq(date), eq(LeaveStatus.APPROVED))).thenReturn(false);
		when(workingHoursRepository.findByDoctorIdAndDayOfWeekAndActiveTrue(
				eq(5L), eq(date.getDayOfWeek()))).thenReturn(List.of(shift));
		when(appointmentRequestRepository.findByDoctorIdAndAppointmentDateAndStatusNot(
				eq(5L), eq(date), eq(AppointmentStatus.CANCELLED))).thenReturn(List.of(booked));

		List<SlotResponse> slots = slotService.getAvailableSlots(5L, date);

		assertEquals(2, slots.size());
		assertFalse(slots.get(0).available());
		assertTrue(slots.get(1).available());
		assertEquals(LocalTime.of(10, 30), slots.get(1).startTime());
		verify(workingHoursRepository).findByDoctorIdAndDayOfWeekAndActiveTrue(
				5L, date.getDayOfWeek());
	}

	@Test
	void returnsNoSlotsWhenDoctorIsOnApprovedLeave() {
		LocalDate date = LocalDate.now().plusDays(3);

		when(doctorProfileRepository.findById(5L)).thenReturn(Optional.of(doctor));
		when(leaveRequestRepository.existsApprovedLeaveForDate(
				eq(5L), eq(date), eq(LeaveStatus.APPROVED))).thenReturn(true);

		assertTrue(slotService.getAvailableSlots(5L, date).isEmpty());
	}
}
