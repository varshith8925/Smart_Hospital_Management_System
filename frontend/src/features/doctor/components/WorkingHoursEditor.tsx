import { useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button, Card, Checkbox, Input } from '../../../components/ui'
import { DayOfWeek } from '../../../types'
import type { WorkingHour } from '../types/workingHoursTypes'
import { validateWorkingHours } from '../workingHoursValidation'

interface WorkingHourDraft extends WorkingHour {
  clientId: string
}

function toDrafts(schedule: WorkingHour[]): WorkingHourDraft[] {
  return schedule.map((entry, index) => ({ ...entry, clientId: `loaded-${index}` }))
}

export function WorkingHoursEditor({
  schedule,
  isSaving,
  onSave,
}: {
  schedule: WorkingHour[]
  isSaving: boolean
  onSave: (schedule: WorkingHour[]) => void
}) {
  const nextClientId = useRef(0)
  const [drafts, setDrafts] = useState<WorkingHourDraft[]>(() =>
    toDrafts(schedule),
  )
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  function addInterval(dayOfWeek: DayOfWeek) {
    setValidationErrors([])
    setDrafts((current) => [
      ...current,
      {
        clientId: `new-${nextClientId.current++}`,
        dayOfWeek,
        startTime: '',
        endTime: '',
        active: true,
      },
    ])
  }

  function updateInterval(
    clientId: string,
    field: 'startTime' | 'endTime',
    value: string,
  ) {
    setValidationErrors([])
    setDrafts((current) =>
      current.map((item) =>
        item.clientId === clientId ? { ...item, [field]: value } : item,
      ),
    )
  }

  function toggleDay(dayOfWeek: DayOfWeek, active: boolean) {
    setValidationErrors([])
    setDrafts((current) => {
      const dayIntervals = current.filter(
        (item) => item.dayOfWeek === dayOfWeek,
      )
      if (dayIntervals.length === 0 && active) {
        return [
          ...current,
          {
            clientId: `new-${nextClientId.current++}`,
            dayOfWeek,
            startTime: '',
            endTime: '',
            active: true,
          },
        ]
      }
      return current.map((item) =>
        item.dayOfWeek === dayOfWeek ? { ...item, active } : item,
      )
    })
  }

  function saveSchedule() {
    const completeSchedule = drafts.map(
      ({ dayOfWeek, startTime, endTime, active }) => ({
        dayOfWeek,
        startTime,
        endTime,
        active,
      }),
    )
    const errors = validateWorkingHours(completeSchedule)
    setValidationErrors(errors)
    if (errors.length === 0) onSave(completeSchedule)
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        saveSchedule()
      }}
    >
      {validationErrors.length > 0 ? (
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          <p className="font-semibold">Correct these schedule issues:</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-2">
        {Object.values(DayOfWeek).map((dayOfWeek) => {
          const dayIntervals = drafts.filter(
            (item) => item.dayOfWeek === dayOfWeek,
          )
          const isActive = dayIntervals.some((item) => item.active)
          const dayLabel =
            dayOfWeek.charAt(0) + dayOfWeek.slice(1).toLowerCase()

          return (
            <Card
              className="min-w-0"
              key={dayOfWeek}
              title={dayLabel}
              action={
                <Checkbox
                  checked={isActive}
                  label={`Active ${dayLabel}`}
                  onChange={(event) =>
                    toggleDay(dayOfWeek, event.target.checked)
                  }
                />
              }
            >
              <div className="grid gap-3">
                {dayIntervals.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No working intervals configured.
                  </p>
                ) : (
                  dayIntervals.map((interval, index) => (
                    <div
                      className="grid min-w-0 gap-3 rounded-xl border border-slate-100 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                      key={interval.clientId}
                    >
                      <Input
                        id={`${interval.clientId}-start`}
                        label={`${dayLabel} interval ${index + 1} start`}
                        onChange={(event) =>
                          updateInterval(
                            interval.clientId,
                            'startTime',
                            event.target.value,
                          )
                        }
                        type="time"
                        value={interval.startTime}
                      />
                      <Input
                        id={`${interval.clientId}-end`}
                        label={`${dayLabel} interval ${index + 1} end`}
                        onChange={(event) =>
                          updateInterval(
                            interval.clientId,
                            'endTime',
                            event.target.value,
                          )
                        }
                        type="time"
                        value={interval.endTime}
                      />
                      <Button
                        aria-label={`Remove ${dayLabel} interval ${index + 1}`}
                        className="self-end"
                        iconOnly
                        onClick={() => {
                          setValidationErrors([])
                          setDrafts((current) =>
                            current.filter(
                              (item) => item.clientId !== interval.clientId,
                            ),
                          )
                        }}
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </div>
                  ))
                )}
                <Button
                  className="justify-self-start"
                  onClick={() => addInterval(dayOfWeek)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Add interval
                </Button>
              </div>
            </Card>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <p className="mr-auto text-sm text-slate-500">
          {drafts.length} interval{drafts.length === 1 ? '' : 's'} in this
          replacement schedule
        </p>
        <Button disabled={isSaving} type="submit">
          {isSaving ? 'Saving schedule…' : 'Save complete schedule'}
        </Button>
      </div>
    </form>
  )
}
