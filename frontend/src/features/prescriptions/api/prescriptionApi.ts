import { axiosInstance } from '../../../api/axiosInstance'
import type {
  CreateDoctorPrescriptionRequest,
  PatientPrescription,
} from '../types/prescriptionTypes'

export const prescriptionApi = {
  async getPatientPrescriptions(
    signal?: AbortSignal,
  ): Promise<PatientPrescription[]> {
    const response = await axiosInstance.get<PatientPrescription[]>(
      '/patient/prescriptions',
      { signal },
    )
    return response.data
  },

  async createDoctorPrescription(
    request: CreateDoctorPrescriptionRequest,
  ): Promise<void> {
    await axiosInstance.post<unknown>('/doctor/prescriptions', request)
  },
}
