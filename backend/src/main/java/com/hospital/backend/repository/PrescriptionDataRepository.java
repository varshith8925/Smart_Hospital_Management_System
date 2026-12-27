package com.hospital.backend.repository;

import com.hospital.backend.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PrescriptionDataRepository extends JpaRepository<Prescription, Long> {
    boolean existsByAppointmentId(Long appointmentId);
    List<Prescription> findByAppointmentPatientIdOrderByCreatedAtDesc(Long patientId);
}
