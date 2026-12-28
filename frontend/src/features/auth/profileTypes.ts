import type { Role } from '../../types'

export interface Profile {
  id: number
  name: string
  email: string
  role: Role
  phone: string | null
  age: number | null
  bloodGroup: string | null
  active: boolean
}

export interface ProfileUpdateRequest {
  name: string
  phone: string | null
  age: number | null
  bloodGroup: string | null
}
