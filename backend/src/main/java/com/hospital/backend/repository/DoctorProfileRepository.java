package com.hospital.backend.repository;

import com.hospital.backend.entity.DoctorProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DoctorProfileRepository extends JpaRepository<DoctorProfile, Long> {
    Optional<DoctorProfile> findByUserId(Long userId);
    List<DoctorProfile> findByDepartmentId(Long departmentId);
    List<DoctorProfile> findByUserActiveTrue();
    List<DoctorProfile> findByDepartmentIdAndUserActiveTrue(Long departmentId);
}
