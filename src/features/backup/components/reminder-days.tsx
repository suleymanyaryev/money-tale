import { useState } from 'react'
import { reminderDaysQuery, saveReminderDays } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { attempt } from '@/shared/undo/undo-actions'
import { defaultReminderDays, isReminderDays, readReminderDays } from '../logic/backup-due'

const save = (days: string) =>
  void attempt('Could not save the reminder', () => saveReminderDays(days))

export function ReminderDays() {
  const rows = useLiveQuery(reminderDaysQuery)
  // What is typed is saved once the field is left or on Enter, as a number on the way to another one
  // may be valid too. Anything else gives way to the saved number.
  const [typed, setTyped] = useState<string>()
  if (!rows) {
    return null
  }
  const days = readReminderDays(rows[0]?.value)
  const off = days === 'off'

  function keep() {
    if (typed !== undefined && isReminderDays(typed)) {
      save(typed)
    }
    setTyped(undefined)
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <label className="flex items-center gap-2">
        After
        <input
          aria-label="Reminder days"
          inputMode="numeric"
          autoComplete="off"
          disabled={off}
          value={off ? '' : (typed ?? String(days))}
          onChange={(event) => setTyped(event.target.value)}
          onBlur={keep}
          onKeyDown={(event) => event.key === 'Enter' && keep()}
          className="min-h-11 w-20 rounded-ui border border-field bg-surface px-3 disabled:opacity-50 lg:min-h-9"
        />
        days
      </label>
      <label className="flex min-h-11 items-center gap-2 lg:min-h-9">
        <input
          type="checkbox"
          aria-label="Reminder off"
          className="accent-(--color-action)"
          checked={off}
          onChange={() => {
            setTyped(undefined)
            save(off ? String(defaultReminderDays) : 'off')
          }}
        />
        Off
      </label>
    </div>
  )
}
