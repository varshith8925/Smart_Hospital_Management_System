package com.hospital.backend.service;

import com.hospital.backend.dto.request.AppointmentCheckoutRequest;
import com.hospital.backend.dto.request.DoctorAppointmentStatusRequest;
import com.hospital.backend.dto.request.PrescriptionIssueRequest;
import com.hospital.backend.dto.response.AppointmentCheckoutResponse;
import com.hospital.backend.dto.response.AppointmentResponse;
import com.hospital.backend.dto.response.IssuedPrescriptionResponse;
import com.hospital.backend.dto.response.MedicalHistoryAggregateResponse;
import com.hospital.backend.entity.Appointment;
import com.hospital.backend.entity.Prescription;
import com.hospital.backend.entity.PrescriptionItem;
import com.hospital.backend.entity.User;
import com.hospital.backend.enums.AppointmentStatus;
import com.hospital.backend.enums.PaymentStatus;
import com.hospital.backend.exception.ConflictException;
import com.hospital.backend.exception.ResourceNotFoundException;
import com.hospital.backend.repository.AppointmentRequestRepository;
import com.hospital.backend.repository.PrescriptionDataRepository;
import com.hospital.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class HospitalFeatureService {
    private static final Set<String> PAYMENT_METHODS =
            Set.of("UPI", "CASH", "BANK_TRANSFER", "OTHER");

    private final AppointmentRequestRepository appointmentRepository;
    private final PrescriptionDataRepository prescriptionRepository;
    private final UserRepository userRepository;

    public HospitalFeatureService(
            AppointmentRequestRepository appointmentRepository,
            PrescriptionDataRepository prescriptionRepository,
            UserRepository userRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public AppointmentCheckoutResponse checkout(
            Long appointmentId,
            String patientEmail,
            AppointmentCheckoutRequest request
    ) {
        if (!PAYMENT_METHODS.contains(request.paymentMethod())) {
            throw new IllegalArgumentException("Unsupported payment method.");
        }
        Appointment appointment = findAppointment(appointmentId);
        if (!appointment.getPatient().getEmail().equalsIgnoreCase(patientEmail)) {
            throw new IllegalArgumentException("You can only pay for your own appointments.");
        }
        if (appointment.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ConflictException("This appointment is already paid.");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ConflictException("A cancelled appointment cannot be paid.");
        }

        String transactionRef = "TXN-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        appointment.setPaymentStatus(PaymentStatus.PAID);
        appointment.setTransactionRef(transactionRef);
        appointmentRepository.save(appointment);
        return new AppointmentCheckoutResponse(
                appointment.getId(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                transactionRef,
                appointment.getAmount()
        );
    }

    public List<IssuedPrescriptionResponse> getPatientPrescriptions(String patientEmail) {
        User patient = findUser(patientEmail);
        return prescriptionRepository.findByAppointmentPatientIdOrderByCreatedAtDesc(patient.getId())
                .stream().map(this::prescriptionResponse).toList();
    }

    @Transactional
    public IssuedPrescriptionResponse issuePrescription(
            String doctorEmail,
            PrescriptionIssueRequest request
    ) {
        Appointment appointment = findAppointment(request.appointmentId());
        if (!appointment.getDoctor().getUser().getEmail().equalsIgnoreCase(doctorEmail)) {
            throw new IllegalArgumentException("You can only prescribe for your own appointments.");
        }
        if (prescriptionRepository.existsByAppointmentId(request.appointmentId())) {
            throw new ConflictException("A prescription already exists for this appointment.");
        }

        Prescription prescription = Prescription.builder()
                .appointment(appointment)
                .diagnosis(request.diagnosis())
                .notes(request.notes())
                .build();
        for (PrescriptionIssueRequest.MedicineRequest medicine : request.items()) {
            prescription.getItems().add(PrescriptionItem.builder()
                    .prescription(prescription)
                    .medicineName(medicine.medicineName())
                    .dosage(medicine.dosage())
                    .frequency(medicine.frequency())
                    .durationDays(medicine.durationDays())
                    .build());
        }
        return prescriptionResponse(prescriptionRepository.save(prescription));
    }

    public MedicalHistoryAggregateResponse getMedicalHistory(
            String doctorEmail,
            Long patientId
    ) {
        User doctor = findUser(doctorEmail);
        User patient = userRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id: " + patientId));

        List<MedicalHistoryAggregateResponse.HistoryPrescriptionResponse> prescriptions =
                prescriptionRepository.findByAppointmentPatientIdOrderByCreatedAtDesc(patient.getId())
                        .stream()
                        .filter(prescription ->
                                prescription.getAppointment().getDoctor().getUser().getId().equals(doctor.getId()))
                        .map(prescription ->
                                new MedicalHistoryAggregateResponse.HistoryPrescriptionResponse(
                                        prescription.getId(),
                                        prescription.getAppointment().getAppointmentDate(),
                                        prescription.getAppointment().getDoctor().getUser().getName(),
                                        prescription.getDiagnosis(),
                                        prescription.getNotes(),
                                        prescription.getItems().stream()
                                                .map(this::medicineResponse)
                                                .toList()
                                ))
                        .toList();

        return new MedicalHistoryAggregateResponse(
                patient.getId(),
                patient.getName(),
                patient.getAge(),
                patient.getBloodGroup(),
                prescriptions
        );
    }

    @Transactional
    public AppointmentResponse updateDoctorStatus(
            Long appointmentId,
            String doctorEmail,
            DoctorAppointmentStatusRequest request
    ) {
        Appointment appointment = findAppointment(appointmentId);
        if (!appointment.getDoctor().getUser().getEmail().equalsIgnoreCase(doctorEmail)) {
            throw new IllegalArgumentException("You can only update your own appointments.");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED
                && request.status() != AppointmentStatus.CANCELLED) {
            throw new IllegalArgumentException("Cannot change a cancelled appointment.");
        }
        appointment.setStatus(request.status());
        return appointmentResponse(appointmentRepository.save(appointment));
    }

    private Appointment findAppointment(Long appointmentId) {
        return appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private IssuedPrescriptionResponse prescriptionResponse(Prescription prescription) {
        return new IssuedPrescriptionResponse(
                prescription.getId(),
                prescription.getAppointment().getId(),
                prescription.getAppointment().getAppointmentDate(),
                prescription.getAppointment().getDoctor().getUser().getName(),
                prescription.getDiagnosis(),
                prescription.getNotes(),
                prescription.getItems().stream().map(this::medicineResponse).toList()
        );
    }

    private IssuedPrescriptionResponse.IssuedMedicineResponse medicineResponse(PrescriptionItem item) {
        return new IssuedPrescriptionResponse.IssuedMedicineResponse(
                item.getMedicineName(),
                item.getDosage(),
                item.getFrequency(),
                item.getDurationDays()
        );
    }

    private AppointmentResponse appointmentResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getPatient().getId(),
                appointment.getPatient().getName(),
                appointment.getDoctor().getId(),
                appointment.getDoctor().getUser().getName(),
                appointment.getDoctor().getDepartment().getName(),
                appointment.getAppointmentDate(),
                appointment.getStartTime(),
                appointment.getEndTime(),
                appointment.getStatus(),
                appointment.getPaymentStatus(),
                appointment.getAmount(),
                appointment.getReason()
        );
    }
}
