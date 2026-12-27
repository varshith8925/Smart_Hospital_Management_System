package com.hospital.backend.repository;

import com.hospital.backend.entity.LeaveRequest;
import com.hospital.backend.enums.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByDoctorIdOrderByCreatedAtDesc(Long doctorId);
    List<LeaveRequest> findByStatusOrderByCreatedAtAsc(LeaveStatus status);
    long countByStatus(LeaveStatus status);

    @Query("""
        SELECT COUNT(l) > 0 FROM LeaveRequest l
        WHERE l.doctor.id = :doctorId
          AND l.status = :status
          AND :date BETWEEN l.startDate AND l.endDate
    """)
    boolean existsApprovedLeaveForDate(
            @Param("doctorId") Long doctorId,
            @Param("date") LocalDate date,
            @Param("status") LeaveStatus status
    );

    @Query("""
        SELECT l FROM LeaveRequest l
        WHERE l.doctor.id = :doctorId
          AND l.status = 'APPROVED'
          AND l.startDate <= :monthEnd
          AND l.endDate >= :monthStart
    """)
    List<LeaveRequest> findApprovedLeavesInRange(
            @Param("doctorId") Long doctorId,
            @Param("monthStart") LocalDate monthStart,
            @Param("monthEnd") LocalDate monthEnd
    );
}
