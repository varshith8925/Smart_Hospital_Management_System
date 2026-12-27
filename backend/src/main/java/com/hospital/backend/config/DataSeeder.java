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
        Department cardiology = findOrCreateDepartment("Cardiology", "Heart and vascular care");
        Department pediatrics = findOrCreateDepartment("Pediatrics", "Child healthcare");
        Department generalMedicine = findOrCreateDepartment(
                "General Medicine", "Primary care and diagnostics");
        Department neurology = findOrCreateDepartment(
                "Neurology", "Brain and nervous system care");
        Department orthopedics = findOrCreateDepartment(
                "Orthopedics", "Bone, joint, and musculoskeletal care");

        findOrCreateUser("Super Admin", "admin@hospital.com", "Admin@123",
                Role.ADMIN, "9000000001", null, null);

        DoctorProfile drAnanya = findOrCreateDoctor(
                "Dr. Ananya Rao", "ananya@hospital.com", "9000000002",
                cardiology, "Interventional Cardiologist", 500.0, 30, 4);
        seedWorkingHours(drAnanya);

        seedAdditionalDoctors(cardiology, pediatrics, generalMedicine, neurology, orthopedics);

        findOrCreateUser("Rahul Sharma", "rahul@example.com", "Patient@123",
                Role.PATIENT, "9876543210", 24, "O+");
    }

    private void seedAdditionalDoctors(
            Department cardiology,
            Department pediatrics,
            Department generalMedicine,
            Department neurology,
            Department orthopedics
    ) {
        seedDoctor("Dr. Vikram Patel", "vikram@hospital.com", "9000000011",
                pediatrics, "Pediatrician", 400.0);
        seedDoctor("Dr. Mira Shah", "mira.shah@hospital.com", "9000000012",
                cardiology, "Cardiac Electrophysiologist", 550.0);
        seedDoctor("Dr. Arjun Nair", "arjun.nair@hospital.com", "9000000013",
                generalMedicine, "Internal Medicine Specialist", 350.0);
        seedDoctor("Dr. Kavya Iyer", "kavya.iyer@hospital.com", "9000000014",
                neurology, "Neurologist", 600.0);
        seedDoctor("Dr. Rohit Mehta", "rohit.mehta@hospital.com", "9000000015",
                orthopedics, "Orthopedic Surgeon", 650.0);
        seedDoctor("Dr. Sneha Kapoor", "sneha.kapoor@hospital.com", "9000000016",
                pediatrics, "Consultant Pediatrician", 420.0);
        seedDoctor("Dr. Karan Malhotra", "karan.malhotra@hospital.com", "9000000017",
                cardiology, "Preventive Cardiologist", 480.0);
        seedDoctor("Dr. Priya Menon", "priya.menon@hospital.com", "9000000018",
                generalMedicine, "Family Medicine Physician", 330.0);
        seedDoctor("Dr. Aditya Bose", "aditya.bose@hospital.com", "9000000019",
                neurology, "Clinical Neurophysiologist", 620.0);
        seedDoctor("Dr. Nisha Reddy", "nisha.reddy@hospital.com", "9000000020",
                orthopedics, "Sports Medicine Specialist", 580.0);
    }

    private void seedDoctor(
            String name,
            String email,
            String phone,
            Department department,
            String specialization,
            double fee
    ) {
        DoctorProfile doctor = findOrCreateDoctor(
                name, email, phone, department, specialization, fee, 30, 4);
        seedWorkingHours(doctor);
    }

    private Department findOrCreateDepartment(String name, String description) {
        return departmentRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> departmentRepository.save(Department.builder()
                        .name(name)
                        .description(description)
                        .build()));
    }

    private DoctorProfile findOrCreateDoctor(
            String name,
            String email,
            String phone,
            Department department,
            String specialization,
            double fee,
            int slotDurationMins,
            int monthlyLeaveLimit
    ) {
        User doctorUser = findOrCreateUser(
                name, email, "Doctor@123", Role.DOCTOR,
                phone, null, null);

        return doctorProfileRepository.findByUserId(doctorUser.getId())
                .orElseGet(() -> doctorProfileRepository.save(DoctorProfile.builder()
                        .user(doctorUser)
                        .department(department)
                        .specialization(specialization)
                        .consultationFee(fee)
                        .slotDurationMins(slotDurationMins)
                        .monthlyLeaveLimit(monthlyLeaveLimit)
                        .build()));
    }

    private User findOrCreateUser(
            String name,
            String email,
            String password,
            Role role,
            String phone,
            Integer age,
            String bloodGroup
    ) {
        return userRepository.findByEmail(email)
                .orElseGet(() -> userRepository.save(User.builder()
                        .name(name)
                        .email(email)
                        .passwordHash(passwordEncoder.encode(password))
                        .role(role)
                        .phone(phone)
                        .age(age)
                        .bloodGroup(bloodGroup)
                        .active(true)
                        .build()));
    }

    private void seedWorkingHours(DoctorProfile doctor) {
        if (!workingHoursRepository.findByDoctorId(doctor.getId()).isEmpty()) {
            return;
        }

        for (DayOfWeek day : List.of(
                DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                DayOfWeek.THURSDAY, DayOfWeek.FRIDAY)) {
            workingHoursRepository.save(WorkingHours.builder()
                    .doctor(doctor)
                    .dayOfWeek(day)
                    .startTime(LocalTime.of(9, 0))
                    .endTime(LocalTime.of(13, 0))
                    .active(true)
                    .build());
            workingHoursRepository.save(WorkingHours.builder()
                    .doctor(doctor)
                    .dayOfWeek(day)
                    .startTime(LocalTime.of(14, 0))
                    .endTime(LocalTime.of(17, 0))
                    .active(true)
                    .build());
        }
    }
}
