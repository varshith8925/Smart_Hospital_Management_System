import { useEffect, useState } from 'react'
import { UserRound } from 'lucide-react'
import { useAppSelector } from '../../app/hooks'
import { PageHeader } from '../../components/common/PageHeader'
import { Button, Card, Input, Skeleton } from '../../components/ui'
import { notifications } from '../../components/common/notifications'
import { selectAuthUser } from '../auth/authSlice'
import { profileApi } from '../auth/profileApi'
import type { Profile, ProfileUpdateRequest } from '../auth/profileTypes'

export function ProfilePage() {
  const authUser = useAppSelector(selectAuthUser)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [age, setAge] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')

  useEffect(() => {
    void profileApi.getProfile()
      .then((value) => {
        setProfile(value)
        setName(value.name)
        setPhone(value.phone ?? '')
        setAge(value.age?.toString() ?? '')
        setBloodGroup(value.bloodGroup ?? '')
      })
      .catch((error) => notifications.error(
        error instanceof Error ? error.message : 'Unable to load your profile.',
      ))
      .finally(() => setLoading(false))
  }, [])

  async function save() {
    const parsedAge = age.trim() ? Number(age) : null
    if (parsedAge !== null && (!Number.isInteger(parsedAge) || parsedAge < 1)) {
      notifications.error('Enter a valid age.')
      return
    }
    const request: ProfileUpdateRequest = {
      name: name.trim(),
      phone: phone.trim() || null,
      age: parsedAge,
      bloodGroup: bloodGroup.trim() || null,
    }
    setSaving(true)
    try {
      const updated = await profileApi.updateProfile(request)
      setProfile(updated)
      notifications.success('Profile updated.')
    } catch (error) {
      notifications.error(error instanceof Error ? error.message : 'Unable to update your profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-7">
      <PageHeader
        description="View and update the account information used by the hospital."
        eyebrow={profile?.role ? `${profile.role} ACCOUNT` : 'PORTAL ACCOUNT'}
        icon={UserRound}
        title="My profile"
      />
      {loading ? (
        <Skeleton className="h-72 rounded-card" />
      ) : profile ? (
        <Card title="Account details">
          <form
            className="grid gap-5 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              void save()
            }}
          >
            <Input id="profile-name" label="Full name" value={name} onChange={(event) => setName(event.target.value)} />
            <Input id="profile-email" label="Email address" value={profile.email} disabled />
            <Input id="profile-phone" label="Phone number" value={phone} onChange={(event) => setPhone(event.target.value)} />
            {profile.role === 'PATIENT' ? (
              <>
                <Input id="profile-age" label="Age" type="number" min="1" value={age} onChange={(event) => setAge(event.target.value)} />
                <Input id="profile-blood-group" label="Blood group" value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)} />
              </>
            ) : null}
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" disabled={saving || name.trim().length === 0}>
                {saving ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card title="Profile unavailable">
          <p className="text-sm text-slate-600">
            {authUser?.name ?? 'Your account'} could not be loaded.
          </p>
        </Card>
      )}
    </div>
  )
}
