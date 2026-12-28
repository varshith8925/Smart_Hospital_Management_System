package com.hospital.backend.service;

import com.hospital.backend.dto.request.BookAppointmentRequest;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.Department;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.User;
import com.hospital.backend.entity.WorkingHours;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.LeaveRequestRepository;
import com.hospital.backend.repository.UserRepository;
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
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

	@Mock
	private AppointmentRequestRepository appointmentRepository;
	@Mock
	private DoctorProfileRepository doctorProfileRepository;
	@Mock
	private UserRepository userRepository;
	@Mock
	private LeaveRequestRepository leaveRepository;
	@Mock
	private WorkingHoursRepository workingHoursRepository;

	private AppointmentService appointmentService;
	private User patient;
	private DoctorProfile doctor;

	@BeforeEach
	void setUp() {
		appointmentService = new AppointmentService(
				appointmentRepository,
				doctorProfileRepository,
				userRepository,
				leaveRepository,
				workingHoursRepository
		);

		patient = User.builder()
				.id(1L)
				.name("Rahul")
				.email("rahul@example.com")
				.active(true)
				.build();

		User doctorUser = User.builder()
				.id(2L)
				.name("Dr. Ananya")
				.email("ananya@hospital.com")
				.active(true)
				.build();
		Department department = Department.builder()
				.id(3L)
				.name("Cardiology")
				.build();
		doctor = DoctorProfile.builder()
				.id(5L)
				.user(doctorUser)
				.department(department)
				.consultationFee(500.0)
				.slotDurationMins(30)
				.build();
	}

	@Test
	void booksAppointmentInsideWorkingHours() {
		LocalDate date = LocalDate.now().plusDays(7);
		LocalTime start = LocalTime.of(10, 0);
		BookAppointmentRequest request = new BookAppointmentRequest(
				5L, date, start, "Chest pain"
		);

		WorkingHours hours = WorkingHours.builder()
				.doctor(doctor)
				.dayOfWeek(date.getDayOfWeek())
				.startTime(LocalTime.of(9, 0))
				.endTime(LocalTime.of(12, 0))
				.active(true)
				.build();

		when(appointmentRepository.findByIdempotencyKey("book-1")).thenReturn(Optional.empty());
		when(userRepository.findByEmail("rahul@example.com")).thenReturn(Optional.of(patient));
		when(doctorProfileRepository.findLockedById(5L)).thenReturn(Optional.of(doctor));
		when(leaveRepository.existsApprovedLeaveForDate(
				eq(5L), eq(date), any())).thenReturn(false);
		when(workingHoursRepository.findByDoctorIdAndDayOfWeekAndActiveTrue(
				eq(5L), eq(date.getDayOfWeek()))).thenReturn(List.of(hours));
		when(appointmentRepository.existsByDoctorIdAndAppointmentDateAndStartTimeAndStatusNot(
				eq(5L), eq(date), eq(start), any())).thenReturn(false);
		when(appointmentRepository.save(any(Appointment.class))).thenAnswer(invocation -> {
			Appointment saved = invocation.getArgument(0);
			saved.setId(99L);
			return saved;
		});

		AppointmentResponse response = appointmentService.bookAppointment(
				"rahul@example.com", request, "book-1"
		);

		assertEquals(99L, response.id());
		verify(appointmentRepository).save(any(Appointment.class));
	}

	@Test
	void rejectsAlreadyBookedSlot() {
		LocalDate date = LocalDate.now().plusDays(7);
		LocalTime start = LocalTime.of(10, 0);
		BookAppointmentRequest request = new BookAppointmentRequest(
				5L, date, start, null
		);

		WorkingHours hours = WorkingHours.builder()
				.doctor(doctor)
				.dayOfWeek(date.getDayOfWeek())
				.startTime(LocalTime.of(9, 0))
				.endTime(LocalTime.of(12, 0))
				.active(true)
				.build();

		when(appointmentRepository.findByIdempotencyKey("book-2")).thenReturn(Optional.empty());
		when(userRepository.findByEmail("rahul@example.com")).thenReturn(Optional.of(patient));
		when(doctorProfileRepository.findLockedById(5L)).thenReturn(Optional.of(doctor));
		when(leaveRepository.existsApprovedLeaveForDate(
				eq(5L), eq(date), any())).thenReturn(false);
		when(workingHoursRepository.findByDoctorIdAndDayOfWeekAndActiveTrue(
				eq(5L), eq(date.getDayOfWeek()))).thenReturn(List.of(hours));
		when(appointmentRepository.existsByDoctorIdAndAppointmentDateAndStartTimeAndStatusNot(
				eq(5L), eq(date), eq(start), any())).thenReturn(true);

		assertThrows(ConflictException.class,
				() -> appointmentService.bookAppointment("rahul@example.com", request, "book-2"));
	}
}
