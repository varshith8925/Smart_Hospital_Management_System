package com.hospital.backend.repository;

import com.hospital.backend.entity.Appointment;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface AppointmentRequestRepository extends JpaRepository<Appointment, Long> {
    java.util.Optional<Appointment> findByIdempotencyKey(String idempotencyKey);
    List<Appointment> findByPatientIdOrderByAppointmentDateDescStartTimeDesc(Long patientId);
    List<Appointment> findByPatientIdAndStatusOrderByAppointmentDateDescStartTimeDesc(Long patientId, AppointmentStatus status);
    List<Appointment> findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(Long doctorId);
    List<Appointment> findByDoctorIdAndAppointmentDateOrderByStartTimeAsc(Long doctorId, LocalDate date);
    List<Appointment> findByDoctorIdAndAppointmentDateAndStatusNot(Long doctorId, LocalDate date, AppointmentStatus excludedStatus);

    boolean existsByDoctorIdAndAppointmentDateAndStartTimeAndStatusNot(
            Long doctorId, LocalDate date, LocalTime startTime, AppointmentStatus excludedStatus
    );

    @Query("SELECT COALESCE(SUM(a.amount), 0.0) FROM Appointment a WHERE a.paymentStatus = :paymentStatus")
    Double sumRevenueByPaymentStatus(@Param("paymentStatus") PaymentStatus paymentStatus);

    @Query("""
        SELECT COUNT(a) FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.appointmentDate BETWEEN :startDate AND :endDate
          AND a.status IN ('PENDING_PAYMENT', 'CONFIRMED', 'RESCHEDULED')
    """)
    long countConflictingAppointments(
            @Param("doctorId") Long doctorId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("""
        SELECT a FROM Appointment a
        WHERE a.doctor.id = :doctorId
          AND a.appointmentDate BETWEEN :startDate AND :endDate
          AND a.status IN ('PENDING_PAYMENT', 'CONFIRMED', 'RESCHEDULED')
    """)
    List<Appointment> findConflictingAppointments(
            @Param("doctorId") Long doctorId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
