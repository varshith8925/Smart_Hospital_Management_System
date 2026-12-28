import { axiosInstance } from '../../api/axiosInstance'
import type { Profile, ProfileUpdateRequest } from './profileTypes'

export const profileApi = {
  async getProfile(): Promise<Profile> {
    const response = await axiosInstance.get<Profile>('/profile')
    return response.data
  },

  async updateProfile(request: ProfileUpdateRequest): Promise<Profile> {
    const response = await axiosInstance.put<Profile>('/profile', request)
    return response.data
  },
}
