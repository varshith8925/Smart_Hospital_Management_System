package com.hospital.backend.repository;

import com.hospital.backend.entity.DoctorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DoctorProfileRepository extends JpaRepository<DoctorProfile, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from DoctorProfile d where d.id = :id")
    java.util.Optional<DoctorProfile> findLockedById(@Param("id") Long id);
    Optional<DoctorProfile> findByUserId(Long userId);
    List<DoctorProfile> findByDepartmentId(Long departmentId);
    List<DoctorProfile> findByUserActiveTrue();
    List<DoctorProfile> findByDepartmentIdAndUserActiveTrue(Long departmentId);
}
