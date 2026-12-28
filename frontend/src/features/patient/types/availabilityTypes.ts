export interface DoctorSlot {
  startTime: string
  endTime: string
  available: boolean
}

export interface DoctorAvailability {
  doctorId: number
  date: string
  onLeave: boolean
  slots: DoctorSlot[]
}
