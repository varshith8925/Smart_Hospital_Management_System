import type { WorkingHour } from './types/workingHoursTypes'

function toMinutes(value: string): number | null {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export function validateWorkingHours(schedule: WorkingHour[]): string[] {
  const errors: string[] = []
  const days = new Map<string, { item: WorkingHour; index: number }[]>()

  schedule.forEach((item, index) => {
    const dayItems = days.get(item.dayOfWeek) ?? []
    dayItems.push({ item, index })
    days.set(item.dayOfWeek, dayItems)

    const start = toMinutes(item.startTime)
    const end = toMinutes(item.endTime)
    if (start === null || end === null) {
      errors.push(
        `${item.dayOfWeek}: enter valid start and end times for interval ${index + 1}.`,
      )
    } else if (end <= start) {
      errors.push(
        `${item.dayOfWeek}: interval ${index + 1} must end after it starts.`,
      )
    }
  })

  days.forEach((items, day) => {
    const ordered = items
      .map(({ item, index }) => ({
        index,
        start: toMinutes(item.startTime),
        end: toMinutes(item.endTime),
      }))
      .filter(
        (
          value,
        ): value is { index: number; start: number; end: number } =>
          value.start !== null && value.end !== null && value.end > value.start,
      )
      .sort((left, right) => left.start - right.start)

    for (let index = 1; index < ordered.length; index += 1) {
      const previous = ordered[index - 1]
      const current = ordered[index]
      if (current.start < previous.end) {
        errors.push(
          `${day}: intervals ${previous.index + 1} and ${current.index + 1} overlap.`,
        )
      }
    }
  })

  return errors
}
