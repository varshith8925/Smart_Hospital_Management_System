import type {
  PrescriptionMedicine,
  PrescriptionRecord,
} from '../../prescriptions/types/prescriptionTypes'

export type PatientHistoryMedicine = PrescriptionMedicine
export type PatientHistoryPrescription = PrescriptionRecord

export interface PatientMedicalHistory {
  patientId: number
  patientName: string
  age: number
  bloodGroup: string
  pastPrescriptions: PatientHistoryPrescription[]
}
