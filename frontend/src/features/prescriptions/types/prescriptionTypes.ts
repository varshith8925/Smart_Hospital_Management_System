export interface PrescriptionMedicine {
  medicineName: string
  dosage: string
  frequency: string
  durationDays: number
}

export interface PrescriptionRecord {
  prescriptionId: number
  appointmentDate: string
  doctorName: string
  diagnosis: string
  notes: string
  items: PrescriptionMedicine[]
}

export interface PatientPrescription extends PrescriptionRecord {
  appointmentId: number
}

export interface CreateDoctorPrescriptionRequest {
  appointmentId: number
  diagnosis: string
  notes: string
  items: PrescriptionMedicine[]
}

export interface PrescriptionApiError {
  message: string
  status?: number
  fieldErrors?: Record<string, string> | null
}
