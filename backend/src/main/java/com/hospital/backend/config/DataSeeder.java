package com.hospital.backend.config;

import com.hospital.backend.entity.Department;
import com.hospital.backend.entity.DoctorProfile;
import com.hospital.backend.entity.User;
import com.hospital.backend.entity.WorkingHours;
import com.hospital.backend.enums.Role;
import com.hospital.backend.repository.DepartmentRepository;
import com.hospital.backend.repository.DoctorProfileRepository;
import com.hospital.backend.repository.UserRepository;
import com.hospital.backend.repository.WorkingHoursRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final WorkingHoursRepository workingHoursRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            DoctorProfileRepository doctorProfileRepository,
            WorkingHoursRepository workingHoursRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.workingHoursRepository = workingHoursRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return; // Already seeded
        }

        // 1. Seed Departments
        Department cardiology = departmentRepository.save(
                Department.builder().name("Cardiology").description("Heart and vascular care").build()
        );
        departmentRepository.save(
                Department.builder().name("Pediatrics").description("Child healthcare").build()
        );
        departmentRepository.save(
                Department.builder().name("General Medicine").description("Primary care and diagnostics").build()
        );

        // 2. Seed Super Admin
        userRepository.save(User.builder()
                .name("Super Admin")
                .email("admin@hospital.com")
                .passwordHash(passwordEncoder.encode("Admin@123"))
                .role(Role.ADMIN)
                .phone("9000000001")
                .active(true)
                .build());

        // 3. Seed Sample Doctor + Working Hours
        User doctorUser = userRepository.save(User.builder()
                .name("Dr. Ananya Rao")
                .email("ananya@hospital.com")
                .passwordHash(passwordEncoder.encode("Doctor@123"))
                .role(Role.DOCTOR)
                .phone("9000000002")
                .active(true)
                .build());

        DoctorProfile drAnanya = doctorProfileRepository.save(DoctorProfile.builder()
                .user(doctorUser)
                .department(cardiology)
                .specialization("Interventional Cardiologist")
                .consultationFee(500.0)
                .slotDurationMins(30)
                .monthlyLeaveLimit(4)
                .build());

        // Mon-Fri 09:00-13:00 and 14:00-17:00
        for (DayOfWeek day : List.of(
                DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                DayOfWeek.THURSDAY, DayOfWeek.FRIDAY)) {
            workingHoursRepository.save(WorkingHours.builder()
                    .doctor(drAnanya)
                    .dayOfWeek(day)
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(13, 0))
                    .active(true)
                    .build());
            workingHoursRepository.save(WorkingHours.builder()
                    .doctor(drAnanya)
                    .dayOfWeek(day)
                    .startTime(LocalTime.of(14, 0))
                    .endTime(LocalTime.of(17, 0))
                    .active(true)
                    .build());
        }

        // 4. Seed Sample Patient
        userRepository.save(User.builder()
                .name("Rahul Sharma")
                .email("rahul@example.com")
                .passwordHash(passwordEncoder.encode("Patient@123"))
                .role(Role.PATIENT)
                .phone("9876543210")
                .age(24)
                .bloodGroup("O+")
                .active(true)
                .build());
    }
}
