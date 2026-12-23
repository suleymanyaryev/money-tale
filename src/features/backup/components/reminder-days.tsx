import { useState } from 'react'
import { reminderDaysQuery, saveReminderDays } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { defaultReminderDays, isReminderDays, readReminderDays } from '../logic/backup-due'

export function ReminderDays() {
  const rows = useLiveQuery(reminderDaysQuery)
  // Kept while the field is edited, so that it can be empty on the way to another number.
  const [typed, setTyped] = useState<string>()
  if (!rows) {
    return null
  }
  const days = readReminderDays(rows[0]?.value)
  const off = days === 'off'

  function type(text: string) {
    setTyped(text)
    if (isReminderDays(text)) {
      void saveReminderDays(text)
    }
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
          onChange={(event) => type(event.target.value)}
          onBlur={() => setTyped(undefined)}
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
            void saveReminderDays(off ? String(defaultReminderDays) : 'off')
          }}
        />
        Off
      </label>
    </div>
  )
}
