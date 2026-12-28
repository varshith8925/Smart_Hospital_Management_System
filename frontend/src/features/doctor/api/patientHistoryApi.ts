import { axiosInstance } from '../../../api/axiosInstance'
import type { PatientMedicalHistory } from '../types/patientHistoryTypes'

export const patientHistoryApi = {
  async getPatientHistory(
    patientId: number,
    signal?: AbortSignal,
  ): Promise<PatientMedicalHistory> {
    const response = await axiosInstance.get<PatientMedicalHistory>(
      `/doctor/patients/${patientId}/history`,
      { signal },
    )
    return response.data
  },
}
