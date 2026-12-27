package com.hospital.backend.repository;

import com.hospital.backend.entity.PrescriptionItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrescriptionRepository extends JpaRepository<PrescriptionItem, Long> {
}
